/**
 * Does a knowledge-base answer admit that the thing asked for is not in its
 * documents ("The full tuition fees … are not specified in the available
 * documents")? Then the web is worth a try. Only explicit admissions count, so
 * a complete answer never goes to the web just for mentioning something it
 * doesn't cover.
 *
 * Pure functions, unit tested.
 */

const DOC = "(documents?|records?|sources?|information|materials?|knowledge base|data|files?|handbooks?)";
const QUALIFIER = "(the\\s+)?((available|provided|retrieved|current|uploaded|given|selected)\\s+)?";

const ADMISSIONS: RegExp[] = [
    // "… is not specified in the available documents"
    new RegExp(`\\b(not|n't)\\s+(specified|stated|mentioned|listed|provided|available|found|included|given|detailed|covered|indicated|shown)\\s+(in|within|by)\\s+${QUALIFIER}${DOC}\\b`, "i"),
    // "The available documents do not include …"
    new RegExp(`\\b${QUALIFIER}${DOC}\\s+(do(es)?\\s+not|don't|doesn't|did\\s+not|didn't)\\s+(contain|include|mention|specify|state|provide|list|cover|have|show|give)\\b`, "i"),
    // "There is no information on the full fee in the documents"
    new RegExp(`\\bno\\s+(specific\\s+|further\\s+|detailed\\s+)?(information|details?|mention|figures?|amounts?)\\s+(on|about|regarding|for|of)\\b.{0,80}\\b(in|within)\\s+${QUALIFIER}${DOC}\\b`, "i"),
];

/** Answers longer than this are substantive enough to keep, even with a "not mentioned" note. */
export const GAP_FALLBACK_MAX_CHARS = 1200;

export function admitsMissingAnswer(text: string): boolean {
    const t = String(text || "").replace(/[’]/g, "'").replace(/\s+/g, " ");
    return ADMISSIONS.some((re) => re.test(t));
}

// "You may refer to the Maps section in the FICT Handbook": points elsewhere instead of answering.
const REDIRECT = /\b(you (may|can|should|could) (refer to|check|consult|look (at|up))|please (refer to|check|consult|look at)|refer to the|kindly refer to|for (more )?details?,? (please )?(refer to|see|check))\b.{0,100}\b(handbook|section|website|webpage|page|portal|document|guide|guidebook|brochure|map|maps|notice|announcement)\b/i;
/** A short answer that only points elsewhere. */
export const REDIRECT_ONLY_MAX_CHARS = 500;

export function onlyRedirects(text: string): boolean {
    const t = String(text || "").replace(/\s+/g, " ").trim();
    return t.length > 0 && t.length < REDIRECT_ONLY_MAX_CHARS && REDIRECT.test(t);
}

/**
 * A knowledge-base answer that should be retried on the web: an explicit
 * admission (and not a long, substantive answer), or a short answer that only
 * sends the student somewhere else.
 */
export function kbAnswerHasGap(text: string): boolean {
    return (admitsMissingAnswer(text) && String(text || "").trim().length < GAP_FALLBACK_MAX_CHARS) || onlyRedirects(text);
}

/**
 * The model sometimes writes out an internal search call instead of answering,
 * e.g. "sub_task:local_search{query:borrow filming equipment university}" or
 * "tool_code print(file_search(...))". That is not an answer: treat it as none.
 */
export function isToolCallLeak(text: string): boolean {
    const t = String(text || "").trim();
    if (!t || t.length > 400) return false;
    return (
        /^(sub_task|tool_code|tool_call|function_call|default_api)\b/i.test(t) ||
        /^[a-z_]+:[a-z_]+\s*\{[^}]*\}\s*$/i.test(t) ||
        /\b(local_search|file_search|google_search|web_search|retrieval)\s*[({]/i.test(t)
    );
}

/** For every answer: solve the question; a document or map is extra, never the answer. */
export const ANSWER_DIRECTLY_RULE = `
ANSWER DIRECTLY: Solve the question with the details in your evidence (block, floor and room; steps; names and contacts; dates; amounts). Never answer only by telling the user to refer to a handbook section, website or document; you may mention one after the actual answer.
LEAD WITH WHAT IS TRUE: Start with the useful answer, not with what is missing. If something does not exist at UTAR, say so plainly as the answer (e.g. "UTAR has no on-campus hostels; students rent nearby accommodation. Here are the options…"), never as "there is no information".
PLACES: When the answer names a place on or near a UTAR campus (a block, lab, office, hall, cafe), add a Google Maps link in exactly this form, with + for spaces and only the place name and campus in the query: [📍 Open in Maps](https://www.google.com/maps/search/?api=1&query=Place+Name+UTAR+Kampar+Campus). Use the campus the place is on.
`;

/** Google Maps search links are safe to keep in answers (a search, not an invented address). */
export function isMapsSearchLink(url: string): boolean {
    return /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[^\s)]+$/i.test(String(url || "").trim());
}

/** The web fallback's own "nothing found" replies; then a partial knowledge-base answer is better. */
export function isWeakWebAnswer(text: string): boolean {
    return /couldn[’']t verify|could not verify|having trouble checking official/i.test(String(text || ""));
}

/**
 * "Can I / am I allowed to …" questions: the verdict comes first, then the rule.
 * The bot used to quote Rule XX s.15 and then say "there isn't an outright ban".
 */
export const VERDICT_FIRST_RULE = `
VERDICT FIRST: When the user asks whether they can, may or are allowed to do something (work or take a job, defer, take two programmes, bring or use something, and so on), start with a one-line verdict in bold: **Yes**, **No**, **Only with approval** or **It depends**, based on UTAR's rules in your evidence. Then name the rule and section (e.g. "Rule XX – Student Code of Conduct, Section 15") and quote or paraphrase it, then give the practical next step.
- When a rule restricts something, the verdict must reflect the restriction. Never soften it into "there is no outright ban".
- Apply the rule to the user's situation. Example: Rule XX Section 15 bars any employment, full-time or part-time, that conflicts with a student's position, so a full-time job while studying full-time is **No**; part-time work may be acceptable only if it does not conflict with studies (check with DSA).
`;

/**
 * "虽然文件中没有明确说明表格的获取地点，但…" / "Walaupun dokumen tidak menyatakan…, …":
 * the model talking about its documents in Chinese or Malay answers. These
 * clauses are dropped (the English ones are kept, because they trigger the
 * web search for the missing detail and are reworded elsewhere).
 */
export function stripSourceTalk(text: string): string {
    return String(text || "")
        .replace(/虽然(?:在)?(?:所提供的|现有的|相关的)?(?:文件|文档|资料|文献)(?:中|里)?(?:并)?(?:没有|未|没)(?:明确)?(?:说明|提到|列出|指出|提及|注明)[^，,。]*[，,]\s*(?:但(?:是)?)?/g, "")
        .replace(/(?:所提供的|现有的|相关的)?(?:文件|文档|资料)(?:中|里)(?:并)?(?:没有|未|没)(?:明确)?(?:说明|提到|列出|指出|提及|注明)[^。\n]*。\s*/g, "")
        .replace(/\b(?:Walaupun|Walau bagaimanapun|Meskipun)\s+dokumen(?:\s+yang\s+(?:diberikan|tersedia))?\s+tidak\s+(?:menyatakan|menyebut|menjelaskan)[^,.\n]*,\s*/gi, "")
        .replace(/\bDokumen(?:\s+yang\s+(?:diberikan|tersedia))?\s+tidak\s+(?:menyatakan|menyebut|menjelaskan)[^.\n]*\.\s*/gi, "");
}

/**
 * "Based on the available information, there are no details on how to apply
 * for … ." as the first sentence of an answer that then gives real details:
 * the answer should start with those details. Runs on the final answer only,
 * after the gap check that looks for these phrases.
 */
const OPENING_GAP = /^(?:based on the (?:available|provided) (?:information|documents),?\s*)?(?:there (?:is|are) no (?:specific |clear |detailed )?(?:details?|information|mention)|(?:the )?(?:available|provided) (?:information|documents) (?:do(?:es)? not|don't|doesn't)|i (?:could not|couldn't|was unable to) find)[^.\n]*\.\s*/i;

export function dropOpeningGap(text: string): string {
    const t = String(text || "");
    const m = t.match(OPENING_GAP);
    if (!m) return t;
    const rest = t.slice(m[0].length).trim();
    return rest.length >= 120 ? rest : t;
}

/**
 * Retrieval reference markers the model sometimes copies into the text ("[4.3, 5.1]", "[2]"),
 * and form-field fragments copied from a document ("[- Destination]"); never Markdown links.
 */
export function stripCitationMarkers(text: string): string {
    return String(text || "")
        .replace(/[ \t]*\[\d+(?:\.\d+)?(?:\s*,\s*\d+(?:\.\d+)?)*\](?!\()/g, "")
        .replace(/[ \t]*\[-\s[^\]\n]{1,40}\](?!\()/g, "");
}

/** "**Next step:**" in the answer's own language (Chinese or Malay answers sometimes keep it in English). */
export function localiseNextStep(text: string): string {
    const t = String(text || "");
    if (!/\*\*Next step:?\*\*:?/i.test(t)) return t;
    const body = t.replace(/\[[^\]]*\]\([^)]*\)|https?:\/\/\S+/g, "");
    const cjk = (body.match(/[一-鿿]/g) || []).length;
    const latinWords = (body.match(/[A-Za-z]{2,}/g) || []).length;
    const malay = (body.match(/\b(dan|untuk|anda|boleh|dengan|tidak|pelajar|sila|atau|yang)\b/gi) || []).length;
    const label = cjk > 20 && cjk > latinWords ? "**下一步：**" : malay >= 4 ? "**Langkah seterusnya:**" : null;
    return label ? t.replace(/\*\*Next step:?\*\*:?/gi, label) : t;
}

/**
 * Adds link lines to the answer's "🔗 Official Links" section, creating it only
 * when there is none. The model sometimes writes its own section, and adding a
 * second one showed two "Official Links" headings. Links already there are skipped. Pure.
 */
export function mergeOfficialLinks(text: string, links: { title: string; uri: string }[]): string {
    const t = String(text || "").trim();
    const heading = /^#{2,3}\s*🔗[^\n]*$/m.exec(t);
    const fresh = links.filter((l) => !t.includes(`](${l.uri})`));
    if (!heading) return fresh.length ? `${t}\n\n### 🔗 Official Links\n\n${fresh.map((l) => `- [${l.title}](${l.uri})`).join("\n")}` : t;
    // The section runs to the next heading or the end.
    const start = heading.index + heading[0].length;
    const next = t.slice(start).search(/\n#{1,6}\s/);
    const end = next >= 0 ? start + next : t.length;
    // Any later duplicate "Official Links" headings fold into the first.
    const before = t.slice(0, end).trimEnd();
    const after = t.slice(end);
    const extra = after.replace(/\n#{2,3}\s*🔗[^\n]*\n+/g, "\n");
    const lines = fresh.map((l) => `- [${l.title}](${l.uri})`).join("\n");
    return `${before}${lines ? `\n${lines}` : ""}${extra}`.trim();
}
