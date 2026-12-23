/**
 * Offices that exist once per campus (dsa-kampar / dsa-sungai-long, ...).
 *
 * When the campus is not stated, the router asked "Kampar or Sungai Long?"
 * even for "how long is the Foundation programme?" or "where can I get
 * counselling?". Instead, answer from both campus offices in one File Search
 * call (the existing two-unit fan-out) and let the answer split by campus only
 * where the campuses differ.
 *
 * Pure functions only, so they can be unit tested.
 */

const CAMPUS_SUFFIX = /-(kampar|sungai-long)$/;

// Which campus office a question belongs to when the router left it on General.
const FAMILY_KEYWORDS: [string, RegExp][] = [
    ["cfs", /\bfoundation\b/i],
    ["dsa", /\b(dsa|counsel+ing|counsel+or|societ(y|ies)|clubs?|src|student (representative )?council|regulation xiii|hostel|accommodation|co-?curricular|student affairs|student activit(y|ies))\b/i],
    // Booking a venue, hall, room or UTAR vehicle is DGS (Department of General
    // Services), not DEF: DGS runs venue allocation and the vehicle fleet.
    ["dgs", /\b(dgs|car sticker|vehicle sticker|parking|bus|buses|shuttle|monthly pass|transport|venues?|halls?|dewan|foyer|lecture (theatre|theater|hall)s?|teaching rooms?|room (booking|availability)|book(ing)? (a |the )?(room|hall|venue|space)|event (space|venue)|vehicles?|van|vans|box ?van|avanza|lorry)\b/i],
    ["def", /\b(air[\s-]?cond(itioner|itioning)?|aircon|repair|broken|maintenance|leak(ing)?|lights?|facilit(y|ies))\b/i],
    ["dss", /\b(dss|security|guard|lost and found|lost item|stolen|theft|safety)\b/i],
];

/** "dsa" for "dsa-kampar", else null. */
export function campusFamily(agentId: string): string | null {
    return CAMPUS_SUFFIX.test(agentId) ? agentId.replace(CAMPUS_SUFFIX, "") : null;
}

export function isCampusQuestion(clarification: string): boolean {
    return /\b(campus|kampus|kampar|sungai\s*long)\b|校区|校园|金宝|双溪龙/i.test(String(clarification || ""));
}

/**
 * [Kampar office, Sungai Long office] to answer from when the router wants to
 * ask "which campus?", or null to keep the router's decision.
 */
export function bothCampusOffices(params: {
    agentId: string;
    needsClarification: boolean;
    clarificationQuestion?: string;
    message: string;
}): [string, string] | null {
    const { agentId, needsClarification, clarificationQuestion = "", message } = params;
    if (!needsClarification || !isCampusQuestion(clarificationQuestion)) return null;
    const family =
        campusFamily(agentId) ??
        (agentId === "general" ? FAMILY_KEYWORDS.find(([, re]) => re.test(message))?.[0] ?? null : null);
    return family ? [`${family}-kampar`, `${family}-sungai-long`] : null;
}

export const BOTH_CAMPUSES_RULE = `
BOTH CAMPUSES RULE: The user did not say which campus, so you have the Kampar and the Sungai Long office of the same department.
- If the answer is the same for both campuses, give it once and say it applies to both.
- If it differs, use one "### Kampar campus" and one "### Sungai Long campus" section, each short.
- If you only have evidence for one campus, answer for that campus, and for the other campus give that campus's office contact or official page instead of leaving it out.
- Do not ask which campus.
`;

/**
 * For every answer: UTAR has two campuses, so a place, office, hours or
 * service must say which campus it is on, and both are shown when the
 * student didn't say which ("Main Library" alone left Kampar students guessing).
 */
export const CAMPUS_LABEL_RULE = `
CAMPUS RULE: UTAR has two campuses, Kampar and Sungai Long.
- When the answer is about a place, facility, office, opening hours, contact or service and the user did not say which campus, give it for both campuses, labelled "Kampar" and "Sungai Long": one small table if the details are the same or similar, short separate sections if they differ.
- Always say which campus a named place is on, e.g. "Main Library (Kampar)".
- Never present one campus's detail as if it applies to all of UTAR. If you only have one campus's detail, say which campus it is for, and for the other campus give its office contact or official page.
`;

/** Tap-to-answer buttons for "which campus?" questions, in the chosen language. */
export function campusChoices(language: unknown): string[] {
    if (language === "ms") return ["Kampus Kampar", "Kampus Sungai Long"];
    if (language === "zh") return ["金宝校区", "双溪龙校区"];
    return ["Kampar Campus", "Sungai Long Campus"];
}

// ---------- which campus the student means ----------

export type Campus = "kampar" | "sungai-long";
export const CAMPUS_NAME: Record<Campus, string> = { kampar: "Kampar", "sungai-long": "Sungai Long" };

/**
 * The campus a piece of text points to, or null when it names none or both.
 * Campus names (EN / BM / 中文) and room codes: Sungai Long blocks are K plus
 * a letter ("KB104"), Kampar blocks a single letter ("D101", "N003"). Pure.
 */
export function campusFromText(text: string): Campus | null {
    const t = String(text || "");
    const sl = /\b(sungai\s*long|sg\.?\s*long|bandar\s+sungai\s+long|kajang|cheras)\b|双溪龙|\bK[A-L]-?\d{3}\b|\bK[AB]\s+block\b|\bblock\s+K[AB]\b/i.test(t);
    const kp = /\b(kampar|perak)\b|金宝|\b[A-HJ-NP]-?\d{3}\b/.test(t) || /\bkampar\b/i.test(t);
    if (sl && !kp) return "sungai-long";
    if (kp && !sl) return "kampar";
    return null;
}

/** Turns of the chat so far: [{ role: "user" | "model", parts: [{ text }] }]. */
type HistoryTurn = { role?: string; parts?: { text?: string }[] };

/**
 * The campus to answer for: named in this question, else the latest campus the
 * student named earlier in this chat, else their saved campus setting. Only
 * the student's own messages count (both-campus answers name both). Pure.
 */
export function resolveCampus(params: { message: string; history?: HistoryTurn[]; preference?: unknown }): { campus: Campus | null; from: "question" | "chat" | "setting" | null } {
    const now = campusFromText(params.message);
    if (now) return { campus: now, from: "question" };
    const turns = Array.isArray(params.history) ? params.history : [];
    for (let i = turns.length - 1; i >= 0; i--) {
        if (turns[i]?.role !== "user") continue;
        const c = campusFromText((turns[i].parts || []).map((p) => p?.text || "").join(" "));
        if (c) return { campus: c, from: "chat" };
    }
    const pref = String(params.preference || "");
    if (pref === "kampar" || pref === "sungai-long") return { campus: pref, from: "setting" };
    return { campus: null, from: null };
}

/**
 * Makes the office choice match the campus. Offices that exist once per campus
 * (DSA, DGS, DEF, DSS, CFS): with a known campus, use that campus's office
 * (and drop the other campus's copy); with no campus, never guess one: answer
 * from both. Other offices are left as they are. Pure.
 */
export function applyCampusGuard(
    route: { agentId: string; secondaryAgentId?: string | null },
    campus: Campus | null
): { agentId: string; secondaryAgentId: string | null } {
    const primaryFamily = campusFamily(route.agentId);
    const secondary = route.secondaryAgentId || null;
    const secondaryFamily = secondary ? campusFamily(secondary) : null;
    const forCampus = (id: string) => {
        const fam = campusFamily(id);
        return fam && campus ? `${fam}-${campus}` : id;
    };
    if (campus) {
        const agentId = forCampus(route.agentId);
        const sec = secondary ? forCampus(secondary) : null;
        return { agentId, secondaryAgentId: sec && sec !== agentId ? sec : null };
    }
    if (!primaryFamily) return { agentId: route.agentId, secondaryAgentId: secondary };
    // Already both campuses of the same office: keep.
    if (secondaryFamily === primaryFamily) return { agentId: `${primaryFamily}-kampar`, secondaryAgentId: `${primaryFamily}-sungai-long` };
    // One campus picked without any campus given: answer from both instead.
    // (A second office of another department is dropped: both campuses matter more.)
    return { agentId: `${primaryFamily}-kampar`, secondaryAgentId: `${primaryFamily}-sungai-long` };
}

/** Answer rule when the campus is known (replaces CAMPUS_LABEL_RULE). */
export function knownCampusRule(campus: Campus, from: "question" | "chat" | "setting"): string {
    const name = CAMPUS_NAME[campus];
    const other = CAMPUS_NAME[campus === "kampar" ? "sungai-long" : "kampar"];
    const why = from === "setting" ? "the student set their campus to" : from === "chat" ? "earlier in this chat the student said they mean" : "the student asked about";
    return `
CAMPUS RULE: UTAR has two campuses; ${why} ${name}.
- Give the ${name} campus details (places, offices, hours, contacts). Say "${name}" where it helps, e.g. "Main Library (${name})".
- Do not add ${other} details unless the student asks, and never present a ${other} detail as the ${name} one.
- If you only have the ${other} detail for something, say so and give the ${name} office contact instead.
`;
}

const CAMPUS_PHONE: Record<Campus, string> = { kampar: "05-468 8888", "sungai-long": "03-9086 0288" };
const CAMPUS_TEL: Record<Campus, string> = { kampar: "tel:+6054688888", "sungai-long": "tel:+60390860288" };
const KAMPAR_RE = /\bkampar\b|金宝/i;
const SUNGAI_LONG_RE = /\bsungai\s*long\b|\bsg\.?\s*long\b|双溪龙/i;

/**
 * Both campuses were searched but the answer names only one (often the other
 * campus's documents had nothing). Adds one line for the missing campus with
 * its office's website and the campus phone number, so a student of that campus
 * is never left with only the other campus's details. Pure.
 */
export function addMissingCampusLine(
    text: string,
    offices: Record<Campus, { name: string; website?: string }>,
    language: unknown
): string {
    const t = String(text || "");
    const hasK = KAMPAR_RE.test(t);
    const hasS = SUNGAI_LONG_RE.test(t);
    if (hasK === hasS) return t; // both named, or neither (a campus-neutral answer)
    const missing: Campus = hasK ? "sungai-long" : "kampar";
    const shown: Campus = hasK ? "kampar" : "sungai-long";
    const shownZh = shown === "kampar" ? "金宝校区" : "双溪龙校区";
    const office = offices[missing];
    const lang = language === "ms" || language === "zh" ? language : (t.match(/[一-鿿]/g) || []).length > 20 ? "zh" : "en";
    const officeRef = office.website ? `[${office.name}](${office.website})` : office.name;
    const phone = `[${CAMPUS_PHONE[missing]}](${CAMPUS_TEL[missing]})`;
    const campusName = lang === "zh" ? (missing === "kampar" ? "金宝校区" : "双溪龙校区") : lang === "ms" ? `Kampus ${CAMPUS_NAME[missing]}` : `${CAMPUS_NAME[missing]} campus`;
    const line =
        lang === "zh"
            ? `**${campusName}：** 以上是${shownZh}的资料。${campusName}的同学请联系 ${officeRef}，或致电 ${phone}。`
            : lang === "ms"
              ? `**${campusName}:** Maklumat di atas adalah untuk Kampus ${CAMPUS_NAME[shown]}. Pelajar ${campusName} boleh menghubungi ${officeRef} atau telefon ${phone}.`
              : `**${campusName}:** The details above are for ${CAMPUS_NAME[shown]} campus. If you're at ${CAMPUS_NAME[missing]}, contact ${officeRef} or call ${phone}.`;
    // Before the links section if there is one, else at the end.
    const at = t.search(/\n#{2,3}\s*🔗/);
    return at >= 0 ? `${t.slice(0, at).trimEnd()}\n\n${line}\n${t.slice(at)}` : `${t.trimEnd()}\n\n${line}`;
}
