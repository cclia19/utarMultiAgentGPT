/**
 * "Who is Dr Liew Soung Yue?", "Goi Bok Min's email", "siapa Chiang Jeng Fong",
 * "廖崇儒是谁": a question about a named staff member. These used to be answered
 * from uploaded documents, which often leave out (or have an older) admin
 * position; the live UTAR Staff Directory is checked first instead.
 *
 * Returns the name to search for, or null. Errs towards null: a name that
 * isn't one costs a directory search that finds nobody, and the documents
 * answer as before.
 *
 * Pure, unit tested.
 */

const HONORIFICS = /^(prof|professor|assoc|associate|asst|assistant|dr|ts|ir|dato'?|datuk|dato|tan sri|mr|ms|mrs|mdm|madam|puan|pn|encik|en|cik|sir|miss|ar|sr)\.?$/i;

// Words that mean the "name" is really something else.
const NOT_A_NAME = new Set([
    "my", "your", "our", "his", "her", "their", "the", "a", "an", "this", "that", "these", "those", "i", "you", "he", "she", "it", "we", "they",
    "best", "responsible", "in", "charge", "incharge", "contact", "person", "staff", "lecturer", "lecturers", "tutor", "supervisor", "advisor",
    "adviser", "coordinator", "counsellor", "counselor", "officer", "manager", "eligible", "allowed", "teaching", "taking", "handling", "behind",
    "utar", "utarchat", "avo", "you?", "there", "here", "online", "available", "going", "coming", "able", "the", "for", "to", "of", "and",
    "student", "students", "president", "vp", "dean", "head", "director", "registrar", "chairperson", "mascot", "chatbot", "bot", "ai",
]);

function clean(candidate: string, allowShort = false): string | null {
    const words = candidate
        .replace(/[?!.,;:]+$/g, "")
        .trim()
        .split(/\s+/)
        .filter((w) => w && !HONORIFICS.test(w));
    if (!words.length || words.length > 5) return null;
    if (words.some((w) => NOT_A_NAME.has(w.toLowerCase()) || !/^[\p{L}][\p{L}'.-]*$/u.test(w))) return null;
    const name = words.join(" ");
    if (words.length === 1 && name.length < (allowShort ? 2 : 4)) return null;
    return name;
}

export function staffNameFromQuestion(question: string): string | null {
    return staffNameQuery(question)?.name ?? null;
}

/**
 * Like staffNameFromQuestion, plus the unit the user named after the person:
 * "Dr Wei of FED" -> { name: "Wei", unit: "FED" }. A short one-word name
 * ("Wei") is accepted only with a unit, because on its own it matches dozens
 * of staff across UTAR.
 */
export function staffNameQuery(question: string): { name: string; unit: string | null } | null {
    const q = String(question || "")
        .replace(/[‘’`]/g, "'")
        .replace(/\s+/g, " ")
        .trim();

    // Chinese: "<name>是谁" (a Chinese name is 2-4 characters).
    const zh = q.match(/^([一-鿿]{2,4})(?:是谁|是誰)[?？]?$/);
    if (zh) return { name: zh[1], unit: null };

    // "What is Dr Wei from FED extension number?", "May I know Ms Tan's email": drop the
    // lead-in so the person-first patterns below still match.
    const LEAD = /^(?:what\s+is|what's|whats|may\s+i\s+(?:know|have)|can\s+i\s+(?:know|have|get)|give\s+me|i\s+need|i\s+want)\s+(?:the\s+)?/i;

    const FIELD = "(?:email|e-mail|contact(?:\\s+(?:number|no\\.?|details?))?|(?:office\\s+)?(?:phone|telephone|tel)(?:\\s+(?:number|no\\.?))?|(?:office\\s+)?(?:extension|ext\\.?)(?:\\s+(?:number|no\\.?))?|office|position|title|role|job)";
    const patterns = [
        /^(?:who\s+is|who's|whos|who\s+was|tell\s+me\s+about|siapa(?:kah)?)\s+(.+?)\s*\??$/i,
        new RegExp(`^(?:what\\s+is|what's|whats|may\\s+i\\s+(?:know|have)|can\\s+i\\s+(?:know|have|get)|give\\s+me)\\s+(?:the\\s+)?${FIELD}\\s+(?:of|for)\\s+(.+?)\\s*\\??$`, "i"),
        new RegExp(`^${FIELD}\\s+(?:of|for)\\s+(.+?)\\s*\\??$`, "i"),
        // "Dr Wei extension", "Prof Lim of FICT email": only with a title in front.
        /^((?:prof|professor|dr|ts|ir|mr|ms|mrs|mdm|madam|puan|encik|en|cik)\.?\s+.+?)\s+(?:office\s+)?(?:email|e-mail|extension|ext\.?|phone|telephone|contact)(?:\s+(?:number|no\.?|details?))?\s*\??$/i,
        /^(.+?)'s\s+(?:office\s+)?(?:email|e-mail|contact|phone|telephone|extension|ext|office|position|title|role|job)\b/i,
    ];
    const tries = [q, q.replace(LEAD, "")];
    for (const re of patterns) {
        const m = tries.map((t) => t.match(re)).find(Boolean);
        if (!m) continue;
        // "Dr Wei of FED", "Ms Tan from DSA", "Mr Lim at DGS Kampar"
        const split = m[1].match(/^(.+?)\s+(?:of|from|in|at)\s+(?:the\s+)?(.+?)$/i);
        if (split) {
            const name = clean(split[1], true);
            if (name) return { name, unit: split[2].replace(/[?!.,;:]+$/g, "").replace(/'s$/i, "").trim() };
        }
        const name = clean(m[1]);
        return name ? { name, unit: null } : null;
    }
    return null;
}
