import { unitHandles } from "./unitResponsibilities";
import { ai, MODEL_NAME } from "./gemini";
import { geminiErrorInfo } from "./analytics/metrics";
import {
    getChatEnabledOrgUnits,
    getOrgUnitById,
    type OrgUnit,
} from "./orgUnits";
import { detectAgentFromText, routeQuestion, resolveControlledAcronym } from "./routing";
import { isPersonRoleQuestion } from "./personRoleQuestion";
import { isIntakeOrCalendarQuestion } from "./conversationSignals";
import { bothCampusOffices } from "./campusOffices";
import { CLARIFY_LANGUAGE_NAMES } from "./clarifyLanguage";

export interface IntentRouteResult {
    agentId: string;
    secondaryAgentId?: string;
    intentCategory?: string;
    retrievalNeeded?: boolean;
    conversationRelation?:
        | "none"
        | "clarification_for_pending"
        | "follow_up_same_topic"
        | "new_standalone_question";
    usePendingQuestion?: boolean;
    needsClarification: boolean;
    clarificationQuestion?: string;
    rewrittenQuestion: string;
    allowWebFallback: boolean;
    routeType:
        | "general_public"
        | "faculty_specific"
        | "admin_specific"
        | "private_sensitive"
        | "unclear"
        | "context_setting";
    confidence: number;
}

type ConversationRelation =
    | "none"
    | "clarification_for_pending"
    | "follow_up_same_topic"
    | "new_standalone_question";

type SemanticRouterJson = {
    intentCategory?: string;
    retrievalNeeded?: boolean;
    conversationRelation?: ConversationRelation;
    usePendingQuestion?: boolean;
    scopeType?: string;
    targetAgentId?: string;
    secondaryTargetAgentId?: string;
    secondaryAgentId?: string;
    agentId?: string;
    needsClarification?: boolean;
    clarificationQuestion?: string;
    rewrittenQuestion?: string;
    allowWebFallback?: boolean;
    routeType?: IntentRouteResult["routeType"];
    confidence?: number;
};

function normalize(text: string): string {
    return String(text || "")
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^\w\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function extractJson(text: string): any {
    const cleaned = String(text || "")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
        throw new Error("Router did not return JSON.");
    }

    return JSON.parse(cleaned.slice(start, end + 1));
}

function buildOrgUnitList(): string {
    return getChatEnabledOrgUnits()
        .map((unit) => {
            const handles = unitHandles(unit.id);
            return `- id: ${unit.id}
  name: ${unit.name}
  shortLabel: ${unit.shortLabel}
  type: ${unit.type}
  campus: ${unit.campus || "not specified"}
  aliases: ${unit.aliases.join(", ")}${handles.length ? `\n  handles: ${handles.join("; ")}` : ""}`;
        })
        .join("\n");
}

function isAcademicContext(unit: OrgUnit): boolean {
    return ["faculty", "centre", "institute"].includes(String(unit.type));
}

function isExplicitContextSettingMessage(text: string): boolean {
    const lower = normalize(text);

    const signals = [
        "i am from",
        "im from",
        "i m from",
        "he is from",
        "she is from",
        "they are from",
        "my faculty is",
        "my department is",
        "my programme is",
        "my program is",
        "i study in",
        "i am studying in",
        "im studying in",
        "i m studying in",
        "i belong to",
        "this is for",
        "this person is from",
    ];

    return signals.some((signal) => lower.includes(normalize(signal)));
}

function getDirectAgent(text: string): string | null {
    const direct = detectAgentFromText(text);
    if (direct) return direct;

    const lower = normalize(text);

    for (const unit of getChatEnabledOrgUnits()) {
        const candidates = [
            unit.id,
            unit.shortLabel,
            unit.name,
            ...unit.aliases,
        ]
            .filter(Boolean)
            .map((v) => normalize(String(v)));

        for (const candidate of candidates) {
            if (!candidate) continue;

            const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regex = new RegExp(`\\b${escaped}\\b`, "i");

            if (regex.test(lower)) return unit.id;
        }
    }

    return null;
}

function clampConfidence(value: unknown): number {
    if (typeof value !== "number" || Number.isNaN(value)) return 0.5;
    return Math.max(0, Math.min(1, value));
}

function sanitizeRouteType(value: unknown): IntentRouteResult["routeType"] {
    if (
        value === "general_public" ||
        value === "faculty_specific" ||
        value === "admin_specific" ||
        value === "private_sensitive" ||
        value === "unclear" ||
        value === "context_setting"
    ) {
        return value;
    }

    return "unclear";
}

function sanitizeConversationRelation(value: unknown): ConversationRelation {
    if (
        value === "clarification_for_pending" ||
        value === "follow_up_same_topic" ||
        value === "new_standalone_question"
    ) {
        return value;
    }

    return "none";
}

function validateAgentId(agentId: unknown): string {
    if (typeof agentId !== "string" || !agentId.trim()) return "general";

    const unit = getOrgUnitById(agentId.trim());
    return unit.enabledForChat ? unit.id : "general";
}

function validateSecondaryAgentId(secondaryId: unknown, primaryId: string): string | undefined {
    if (typeof secondaryId !== "string" || !secondaryId.trim()) return undefined;
    const trimmed = secondaryId.trim();
    if (trimmed === primaryId) return undefined;
    const unit = getOrgUnitById(trimmed);
    return unit.enabledForChat && unit.id !== primaryId ? unit.id : undefined;
}

function validateSemanticRouterJson(params: {
    raw: SemanticRouterJson;
    originalQuestion: string;
}): IntentRouteResult {
    const { raw, originalQuestion } = params;

    const agentId = validateAgentId(raw.targetAgentId || raw.agentId);
    const secondaryAgentId = validateSecondaryAgentId(
        raw.secondaryTargetAgentId || raw.secondaryAgentId,
        agentId
    );
    const selectedUnit = getOrgUnitById(agentId);

    const rewrittenQuestion =
        typeof raw.rewrittenQuestion === "string" && raw.rewrittenQuestion.trim()
            ? raw.rewrittenQuestion.trim()
            : originalQuestion;

    let routeType = sanitizeRouteType(raw.routeType);
    let needsClarification = Boolean(raw.needsClarification);

    const clarificationQuestion =
        typeof raw.clarificationQuestion === "string" &&
        raw.clarificationQuestion.trim()
            ? raw.clarificationQuestion.trim()
            : "May I know which faculty, programme, department, or campus this is related to?";

    if (needsClarification) {
        routeType = "unclear";
    }

    if (routeType === "faculty_specific" && !isAcademicContext(selectedUnit)) {
        routeType = selectedUnit.id === "general" ? "general_public" : "admin_specific";
    }

    if (routeType === "admin_specific" && isAcademicContext(selectedUnit)) {
        routeType = "faculty_specific";
    }

    if (routeType === "context_setting") {
        const directAgent = getDirectAgent(originalQuestion);

        if (!directAgent || !isExplicitContextSettingMessage(originalQuestion)) {
            routeType = isAcademicContext(selectedUnit)
                ? "faculty_specific"
                : selectedUnit.id === "general"
                    ? "general_public"
                    : "admin_specific";
            needsClarification = false;
        }
    }

    const conversationRelation = sanitizeConversationRelation(
        raw.conversationRelation
    );

    let usePendingQuestion =
        typeof raw.usePendingQuestion === "boolean"
            ? raw.usePendingQuestion
            : false;

    if (
        conversationRelation === "clarification_for_pending" ||
        conversationRelation === "follow_up_same_topic"
    ) {
        usePendingQuestion = true;
    }

    if (conversationRelation === "new_standalone_question") {
        usePendingQuestion = false;
    }

    return {
        agentId,
        secondaryAgentId,
        intentCategory:
            typeof raw.intentCategory === "string"
                ? raw.intentCategory
                : "unknown",
        retrievalNeeded:
            typeof raw.retrievalNeeded === "boolean"
                ? raw.retrievalNeeded
                : true,
        conversationRelation,
        usePendingQuestion,
        needsClarification,
        clarificationQuestion,
        rewrittenQuestion,
        allowWebFallback: Boolean(raw.allowWebFallback),
        routeType,
        confidence: clampConfidence(raw.confidence),
    };
}

function applySafetyGuards(params: {
    result: IntentRouteResult;
    message: string;
    rawMessage?: string;
    currentAgentId: string;
    pendingQuestion: string | null;
    acronymPrimaryAgentId?: string | null;
}): IntentRouteResult {
    const { result, message, rawMessage, currentAgentId, pendingQuestion, acronymPrimaryAgentId } = params;

    let agentId = acronymPrimaryAgentId || result.agentId;
    let secondaryAgentId = result.secondaryAgentId;

    if (acronymPrimaryAgentId && acronymPrimaryAgentId !== result.agentId) {
        if (result.secondaryAgentId) {
            secondaryAgentId = result.agentId;
        } else {
            secondaryAgentId = undefined;
        }
    }

    if (secondaryAgentId === agentId) {
        secondaryAgentId = undefined;
    }

    const currentUnit = getOrgUnitById(currentAgentId);
    const selectedUnit = getOrgUnitById(agentId);
    const directAgent = getDirectAgent(message);

    if (result.routeType === "context_setting") {
        if (!directAgent || !isExplicitContextSettingMessage(message)) {
            return {
                ...result,
                agentId,
                secondaryAgentId: undefined,
                routeType: isAcademicContext(selectedUnit)
                    ? "faculty_specific"
                    : selectedUnit.id === "general"
                        ? "general_public"
                        : "admin_specific",
                needsClarification: false,
            };
        }
    }

    if (
        pendingQuestion &&
        directAgent &&
        (
            result.usePendingQuestion === true ||
            isExplicitContextSettingMessage(message)
        )
    ) {
        const targetUnit = getOrgUnitById(directAgent);

        return {
            agentId: targetUnit.id,
            secondaryAgentId: undefined,
            intentCategory: result.intentCategory || "unknown",
            retrievalNeeded: true,
            conversationRelation: "clarification_for_pending",
            usePendingQuestion: true,
            needsClarification: false,
            clarificationQuestion: "",
            rewrittenQuestion: `${pendingQuestion}. Additional context from user: ${message}.`,
            allowWebFallback: false,
            routeType: isAcademicContext(targetUnit)
                ? "faculty_specific"
                : targetUnit.id === "general"
                    ? "general_public"
                    : "admin_specific",
            confidence: Math.max(result.confidence, 0.95),
        };
    }

    const rawMsg = String(rawMessage || message || "").trim();
    const isRouteOrScheduleQuery =
        /^(route\s*\d+|schedule\s*[ivx\d]+|westlake.*|option\s*\d+|\d+)$/i.test(message.trim()) ||
        /^(route\s*\d+|schedule\s*[ivx\d]+|westlake.*|option\s*\d+|\d+)$/i.test(rawMsg) ||
        (/route\s*\d+/i.test(message) && (currentAgentId === "dgs-kampar" || currentAgentId === "dgs-sungai-long" || agentId === "dgs-kampar" || agentId === "dgs-sungai-long")) ||
        (/bus\s*schedule/i.test(message) && (/route\s*\d+/i.test(message) || /^\d+$/.test(rawMsg) || /option\s*\d+/i.test(rawMsg))) ||
        (/bus\s*schedule/i.test(pendingQuestion || "") && (/route\s*\d+/i.test(message) || /route\s*\d+/i.test(rawMsg) || /^\d+$/.test(rawMsg) || /option\s*\d+/i.test(rawMsg)));

    if (isRouteOrScheduleQuery) {
        let targetAgentId: string | null = currentAgentId !== "general" ? currentAgentId : (agentId !== "general" ? agentId : null);
        if (!targetAgentId || targetAgentId === "general") {
            if (/sungai\s*long|sl/i.test(message) || /sungai\s*long|sl/i.test(pendingQuestion || "")) {
                targetAgentId = "dgs-sungai-long";
            } else if (/kampar/i.test(message) || /kampar/i.test(pendingQuestion || "")) {
                targetAgentId = "dgs-kampar";
            }
        }
        if (targetAgentId) {
            const targetUnit = getOrgUnitById(targetAgentId);
            const routeTerm = rawMsg && rawMsg.length < 30 ? (rawMsg.match(/^\d+$/) ? `Route ${rawMsg}` : rawMsg) : message;
            const resolvedQuery = /timetable|trip|departure/i.test(message)
                ? message
                : `Show me the specific trip timetable and departure times for ${routeTerm} of the UTAR bus schedule.`;

            return {
                ...result,
                agentId: targetAgentId,
                secondaryAgentId: undefined,
                retrievalNeeded: true,
                needsClarification: false,
                rewrittenQuestion: resolvedQuery,
                usePendingQuestion: Boolean(pendingQuestion),
                conversationRelation: pendingQuestion ? "clarification_for_pending" : "follow_up_same_topic",
                routeType: isAcademicContext(targetUnit) ? "faculty_specific" : "admin_specific",
                confidence: Math.max(result.confidence, 0.95),
            };
        }
    }

    // Intake / commencement / academic-calendar questions are owned by DACE.
    // The General store only holds the postgraduate handbook's calendar, which
    // produced "5 Oct 2026 for everyone" answers. Only overrides a General route;
    // an explicit faculty/unit route is kept.
    if (
        agentId === "general" &&
        result.routeType !== "private_sensitive" &&
        (isIntakeOrCalendarQuestion(message) || isIntakeOrCalendarQuestion(rawMsg))
    ) {
        return {
            ...result,
            agentId: "dace",
            secondaryAgentId: secondaryAgentId === "dace" ? undefined : secondaryAgentId,
            retrievalNeeded: true,
            needsClarification: false,
            clarificationQuestion: "",
            routeType: "admin_specific",
            confidence: Math.max(result.confidence, 0.9),
        };
    }

    // "Which campus?" for an office that exists at both campuses: answer from
    // both campus offices instead of asking (lib/campusOffices.ts).
    const campusPair = bothCampusOffices({
        agentId,
        needsClarification: result.needsClarification,
        clarificationQuestion: result.clarificationQuestion,
        message: `${rawMsg} ${message}`,
    });
    if (campusPair) {
        return {
            ...result,
            agentId: campusPair[0],
            secondaryAgentId: campusPair[1],
            retrievalNeeded: true,
            needsClarification: false,
            clarificationQuestion: "",
            routeType: "admin_specific",
        };
    }

    // Person and role questions take staff directory / single unit path and must NOT fan out
    const isRole = isPersonRoleQuestion(message).isRoleQuestion || isPersonRoleQuestion(rawMsg).isRoleQuestion;
    if (isRole || result.needsClarification || result.routeType === "private_sensitive" || result.routeType === "unclear") {
        secondaryAgentId = undefined;
    }

    return {
        ...result,
        agentId,
        secondaryAgentId,
    };
}

function fallbackRoute(params: {
    message: string;
    currentAgentId: string;
    pendingQuestion: string | null;
}): IntentRouteResult {
    const { message, currentAgentId, pendingQuestion } = params;

    const directAgent = getDirectAgent(message);

    if (pendingQuestion && directAgent) {
        const targetUnit = getOrgUnitById(directAgent);

        return {
            agentId: targetUnit.id,
            secondaryAgentId: undefined,
            intentCategory: "unknown",
            retrievalNeeded: true,
            conversationRelation: "clarification_for_pending",
            usePendingQuestion: true,
            needsClarification: false,
            clarificationQuestion: "",
            rewrittenQuestion: `${pendingQuestion}. Additional context from user: ${message}.`,
            allowWebFallback: false,
            routeType: isAcademicContext(targetUnit)
                ? "faculty_specific"
                : targetUnit.id === "general"
                    ? "general_public"
                    : "admin_specific",
            confidence: 0.8,
        };
    }

    const fallback = routeQuestion(message, currentAgentId);
    if (fallback.agentId === "general" && isIntakeOrCalendarQuestion(message)) {
        fallback.agentId = "dace";
        fallback.needsClarification = false;
        fallback.clarificationMessage = undefined;
    }

    return {
        agentId: fallback.agentId,
        secondaryAgentId: undefined,
        intentCategory: "unknown",
        retrievalNeeded: true,
        conversationRelation: "none",
        usePendingQuestion: false,
        needsClarification: fallback.needsClarification,
        clarificationQuestion: fallback.clarificationMessage,
        rewrittenQuestion: message,
        allowWebFallback: fallback.agentId === "general",
        routeType: fallback.needsClarification
            ? "unclear"
            : fallback.agentId === "general"
                ? "general_public"
                : isAcademicContext(getOrgUnitById(fallback.agentId))
                    ? "faculty_specific"
                    : "admin_specific",
        confidence: 0.3,
    };
}

export async function routeWithLLM(params: {
    message: string;
    rawMessage?: string;
    currentAgentId?: string;
    pendingQuestion?: string | null;
    /** The language the student chose (en / ms / zh), for the clarification question. */
    language?: string;
}): Promise<IntentRouteResult> {
    const message = String(params.message || "").trim();
    const rawMessage = String(params.rawMessage || message).trim();
    const currentAgentId = params.currentAgentId || "general";
    const pendingQuestion = params.pendingQuestion || null;

    const acronymResult = resolveControlledAcronym(rawMessage) || resolveControlledAcronym(message);
    // DSA / DSS / DGS without a campus: answer from both campus offices
    // instead of asking (lib/campusOffices.ts).
    const acronymCampusPair = acronymResult
        ? bothCampusOffices({
              agentId: acronymResult.agentId,
              needsClarification: acronymResult.needsClarification,
              clarificationQuestion: acronymResult.clarificationMessage,
              message: `${rawMessage} ${message}`,
          })
        : null;
    if (acronymCampusPair) {
        return {
            agentId: acronymCampusPair[0],
            secondaryAgentId: acronymCampusPair[1],
            intentCategory: "admin_service",
            retrievalNeeded: true,
            conversationRelation: "none",
            usePendingQuestion: false,
            needsClarification: false,
            clarificationQuestion: "",
            rewrittenQuestion: message,
            allowWebFallback: true,
            routeType: "admin_specific",
            confidence: 0.9,
        };
    }
    if (acronymResult && acronymResult.needsClarification) {
        const selectedUnit = getOrgUnitById(acronymResult.agentId);
        return {
            agentId: acronymResult.agentId,
            secondaryAgentId: undefined,
            intentCategory: "admin_service",
            retrievalNeeded: true,
            conversationRelation: "none",
            usePendingQuestion: false,
            needsClarification: true,
            clarificationQuestion: acronymResult.clarificationMessage || "",
            rewrittenQuestion: message,
            allowWebFallback: false,
            routeType: "unclear",
            confidence: 1.0,
        };
    }

    const acronymPrimaryAgentId = acronymResult && !acronymResult.needsClarification
        ? acronymResult.agentId
        : null;

    const currentUnit = getOrgUnitById(currentAgentId);
    const orgUnitList = buildOrgUnitList();

    const routerPrompt = `
You are the semantic intent router for UTARGPT.

You DO NOT answer the user's question. You only classify intent and decide routing.

Available assistants:
${orgUnitList}

Current session context:
- currentAgentId: ${currentAgentId}
- currentAgentName: ${currentUnit.name}
- currentAgentType: ${currentUnit.type}
- pendingPreviousQuestion: ${pendingQuestion || "None"}

Latest user message:
${message}

Routing principles:
0. Each assistant's "handles" list says what that unit is responsible for (taken from its official website and its own documents). Route to the unit whose "handles" covers the question. Prefer the specific unit that owns a procedure over a central office (General Assistant, Registrar) unless no unit's list covers it.
1. Understand meaning, not keywords.
2. Broad university-wide questions go to General Assistant.
   Examples: UTAR president, vice president, campus, location, faculties, general offices, university-wide info.
2a. Intakes, intake dates, trimester/semester start or commencement dates, the academic calendar, and new-student reporting dates belong to the Division of Admissions and Credit Evaluation ("dace"), NOT the General Assistant. These dates differ by programme level (foundation, undergraduate, postgraduate) and some programmes (e.g. MBBS, Nursing), so do NOT ask for clarification: route to "dace" with retrievalNeeded = true and keep the question as asked.
2b. If the user questions, challenges, or corrects a previous answer ("are you sure", "you are wrong", "why did you say..."), set retrievalNeeded = true and route to the unit that owns the facts in question, not to the General Assistant by default. The rewrittenQuestion must restate the underlying factual question including the user's correction.
3. Faculty/programme-specific questions go to the relevant faculty only when faculty/programme is known.
   - NOTE: If the user states they belong to a specific faculty (e.g. "FCS student" or "我是中文系学生") or asks about a procedure (like "certification letter", "internship application", "student assistance fund", or "financial aid / 助学金") in a faculty context, you MUST route to that specific faculty assistant (e.g., "fcs"). Do NOT automatically route to central departments (like "registrar" or "darp") because faculties at UTAR administer their own local forms, placement guidelines, and student funds.
4. Ask a clarification question ONLY when any answer would be wrong or useless without it (e.g. electives for an unknown programme). If a useful general answer exists (a university-wide process, both campuses, or the usual options), do NOT ask: set needsClarification = false and answer; the answer can invite the user to name their faculty or campus for specifics. Never reply with only a question when you could help first.
5. If current context is a faculty and the latest question is a faculty-dependent follow-up, keep that faculty unless the user clearly asks about another unit or university-wide topic.
6. Unknown UTAR staff/person:
   - General first if faculty is unknown.
   - If user later gives faculty/department, route to that faculty and retry original pending question.
7. Complaint / lecturer / marking / course issue:
   - Course-related, lecturer-related, assignment-related, marking-related complaints are faculty/programme/course issues.
   - Do NOT route to Registrar unless the complaint is clearly about registration records, official student records, admission records, or university-wide administration.
   - If faculty/programme/course context is missing, ask for faculty/programme/course.
   - If current faculty context exists, keep current faculty.
7a. Opinions and rankings of people ("most popular lecturer", "best prof", "favourite tutor", "coolest dean"):
   - There is no official data to rank staff, so knowing the faculty would not help. Do NOT ask for faculty/programme.
   - Set intentCategory = "casual_or_social", retrievalNeeded = false, needsClarification = false.
   - Exception: named awards ("who won the best lecturer award") are factual: retrievalNeeded = true.
8. Electives / study plan / course structure / subjects:
   - These require programme and usually year/trimester/semester.
   - If missing, ask for programme and year/semester.
   - Do not answer with generic advice.
9. Borrow / loan / request resource:
    - Financial loan / PTPTN / scholarship / funding -> scholarship or finance. (NOTE: Local faculty student assistance funds / "助学金" asked within a faculty context should stay in the faculty context, as some faculties like FCS/中华研究院 administer their own local student assistance funds).
   - Book / academic resource -> library.
   - Physical object / equipment / cable / adapter / tool -> faculty/lab/IT context, not scholarship.
   - Borrowing cameras, filming, audio-visual, sound, event or sports equipment: do NOT ask which faculty or campus. Route to the unit whose "handles" covers equipment loans if one does, otherwise "general", with retrievalNeeded = true and needsClarification = false.
   - Booking a venue, hall, foyer, lecture theatre, teaching room or event space, or checking its availability -> the Department of General Services of that campus ("dgs-kampar" / "dgs-sungai-long"), NOT the Department of Estates and Facilities (DEF). DGS handles venue allocation and online venue booking.
   - Booking, renting or chartering a UTAR bus, car, Avanza, van or box van, and the charges for it -> DGS of that campus. This is not the bus timetable.
   - DEF handles buildings, repairs, maintenance, air-conditioning and physical facilities, not bookings.
   - Room codes tell the campus: Sungai Long blocks start with K plus a letter (KA, KB, KC, KD, KE, KF ... e.g. "KB104", "KA201"), so route to the Sungai Long office. Kampar blocks are a single letter (e.g. "D101", "N003", "E-2-11") -> Kampar office.
   - If the campus is not stated for a DGS booking question, set needsClarification = true with a campus question (the system then answers from both campus offices).
10. Acronyms:
    - Infer using context when reasonable.
    - If ambiguous, ask clarification.
11. Supervisor recommendation:
    - Faculty/programme context required.
    - Ask if missing.
    - Later answer should say "potential suitable supervisors", not objective "best".
12. Private/sensitive:
    - CGPA, result, payment record, password, student ID, personal records -> private_sensitive.
    - NOTE: Only classify as "private_sensitive" if the user is asking to VIEW, REVEAL, check, or retrieve their specific personal value (e.g. checking their grades or showing their actual phone number/address).
    - Questions about a procedure, fee, place or form are NOT private, even when they mention an ID, card, password or record: "where do I collect my student ID card", "lost student ID replacement fee", "how do I reset my portal password", "how do I get my transcript". Route them normally with retrievalNeeded = true.
    - If the user is asking HOW to update, change, or submit a request to update their personal information (e.g. asking for the "student details change form" or "FM-DACE-031" procedure), this is a public procedural request, NOT private_sensitive. It should be routed to the respective faculty or general assistant to search the knowledge base for the procedure.
    - No web fallback for private_sensitive.
13. Context-setting:
    - routeType "context_setting" only when user explicitly says they/the person are from a faculty/department/programme.
    - Do not use context_setting for normal questions.
14. Retrieval:
    - retrievalNeeded = false for greetings, thanks, small talk, jokes, playful social messages, academic integrity refusals, and simple conversational replies.
    - retrievalNeeded = true for factual UTAR questions, policies, staff, contacts, programme info, fees, exams, offices, procedures, complaints, and academic matters.
15. Language preference:
    - If the user query specifies a target language, translation, or reply format preference (e.g. "respond in Chinese", "translate to Malay", "reply in Mandarin"), you MUST preserve this instruction/constraint verbatim in the output "rewrittenQuestion".
16. Add/Drop / Course Registration:
    - Add/Drop, manual registration, and credit hour overload are faculty/centre-specific at UTAR.
    - Academic probation credit limits (governed by Regulation II) are university-wide and NOT faculty-specific. If the user asks about credit limits or study load limits under academic probation, route them directly to the General Assistant (retrievalNeeded = true) to consult Regulation II from the General Knowledge Base. Do NOT ask for clarification or faculty context for academic probation limits.
    - If the user is already in a faculty context (e.g., FCS), keep them in that faculty context.
    - If the user is in the General context and asks about Add/Drop or manual registration without specifying their faculty/centre, you MUST set "needsClarification" to true and ask them which faculty/centre they belong to (e.g. "Could you please specify which faculty or centre you belong to so I can provide the correct add/drop procedures?").
17. Student Representative Council (SRC) & Regulation XIII:
    - Questions about SRC, election rules, Regulation XIII, or student council Constitution belong to the Department of Student Affairs (DSA). Route to "dsa-kampar" or "dsa-sungai-long". Do NOT route to "vp-student-alumni" (OVP SDAR).
18. CGPA Calculation & Grading System (Rule IV):
    - Questions asking HOW CGPA is calculated, Grade Point Average formulas, grade point mappings, or passing grade rules (Rule IV) belong to the Division of Examination and Awards (DEAS). Route to "deas".
19. Cross-Department Fan-Out (Conservative):
    - If the user's prompt plainly asks two distinct questions or inquiries about two distinct UTAR organizational units (e.g. combining inquiries for two different departments, divisions, or faculties in one prompt):
      - Set "targetAgentId" to the primary unit (the first or main topic).
      - Set "secondaryTargetAgentId" to the second unit (the other topic).
    - HARD RULE: Cap at 2 units maximum (targetAgentId and secondaryTargetAgentId). Never return 3 or more units.
    - BIAS HARD TOWARD NO SECONDARY: When in doubt, or if the question is single-topic, general, or asks about only one unit, leave "secondaryTargetAgentId" as null or empty string. Do NOT add a secondary assistant unless explicitly and clearly asked about two distinct units.
    - Do NOT set "secondaryTargetAgentId" for staff directory / person-role questions, casual chat, complaints, private/sensitive data requests, or single-unit questions.

Conversation relation:
- If there is a pendingPreviousQuestion, decide if the latest message is:
  1. "clarification_for_pending": user provides missing detail.
     Example: pending "What electives are offered?", latest "CS Y2S2".
  2. "follow_up_same_topic": user asks follow-up about same subject/person.
     Example: previous person "Aun Yichiet", latest "tell me more about his achievements".
  3. "new_standalone_question": user changes topic.
     Example: pending "I want to complain", latest "what are the electives next semester".
  4. "none": no relation.
- usePendingQuestion = true only for clarification_for_pending or follow_up_same_topic.
- usePendingQuestion = false for new_standalone_question.

Return ONLY valid JSON. No markdown.

JSON schema:
{
  "intentCategory": "university_info" | "staff_profile" | "faculty_programme" | "admin_service" | "borrow_or_request_resource" | "complaint_feedback" | "recommendation" | "academic_integrity" | "casual_or_social" | "casual_or_offtopic" | "private_sensitive" | "unknown",
  "scopeType": "university_wide" | "faculty_specific" | "admin_unit" | "personal_private" | "needs_clarification" | "casual",
  "targetAgentId": "one valid assistant id from the available assistants",
  "secondaryTargetAgentId": "optional second assistant id ONLY if prompt plainly asks two distinct questions for two different units, else null",
  "retrievalNeeded": true or false,
  "conversationRelation": "none" | "clarification_for_pending" | "follow_up_same_topic" | "new_standalone_question",
  "usePendingQuestion": true or false,
  "needsClarification": true or false,
  "clarificationQuestion": "one concise follow-up question written in ${CLARIFY_LANGUAGE_NAMES[params.language || ""] || "the language of the question"}, or empty string",
  "rewrittenQuestion": "clear self-contained retrieval query with known context included",
  "allowWebFallback": true or false,
  "routeType": "general_public" | "faculty_specific" | "admin_specific" | "private_sensitive" | "unclear" | "context_setting",
  "confidence": number between 0 and 1
}
`;

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: [{ role: "user", parts: [{ text: routerPrompt }] }],
            config: { temperature: 0 },
        });

        const parsed = extractJson(response.text ?? "");

        const validated = validateSemanticRouterJson({
            raw: parsed,
            originalQuestion: message,
        });

        return applySafetyGuards({
            result: validated,
            message,
            rawMessage,
            currentAgentId,
            pendingQuestion,
            acronymPrimaryAgentId,
        });
    } catch (error) {
        // A Gemini API failure (no credit, quota, key, outage) must not be
        // disguised as a web-search question: let the chat route reply
        // "temporarily unavailable". Only a malformed router reply falls back.
        const apiError = geminiErrorInfo(error);
        if (apiError) {
            console.error(`Semantic Router Error: Gemini ${apiError.status} ${apiError.message}`);
            throw error;
        }
        console.error("Semantic Router Error:", error);

        return fallbackRoute({
            message,
            currentAgentId,
            pendingQuestion,
        });
    }
}