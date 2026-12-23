/**
 * Small facts and link fixes that must never be left to the model:
 * campus security hotlines, trimester dates the official page has since
 * removed, mistyped UTAR addresses and leaked "KB" (knowledge base) talk.
 *
 * Pure, unit tested.
 */

/** DSS 24-hour hotlines. Sources: DSS-SL Emergency Hotline.pdf (Sungai Long store); dss.kpr.utar.edu.my (checked 23 Dec 2026). */
export const DSS_HOTLINE = { kampar: "016-210 0863", sungaiLong: "016-210 0861" } as const;

export const HOTLINE_RULE = `
CAMPUS SECURITY HOTLINES (24 hours, verified): Department of Safety and Security Kampar ${DSS_HOTLINE.kampar}; Sungai Long ${DSS_HOTLINE.sungaiLong}. Never give one campus's number for the other. Life-threatening emergency: 999.
`;

const HOTLINE = /\(?\+?6?0?16\)?[\s-]*210[\s-]*0[\s-]*86[13]\b/g;
const KAMPAR = /\b(kampar|kpr)\b|金宝/i;
const SUNGAI_LONG = /\bsungai\s*long\b|双溪龙/i;

/**
 * The two numbers differ by one digit and web answers have mixed them up.
 * A line (or, failing that, the whole answer / answering office) that is about
 * one campus only gets that campus's number.
 */
export function fixHotlines(text: string, agentId = ""): string {
    const src = String(text || "");
    if (!/210[\s-]*0[\s-]*86[13]/.test(src)) return src;
    const campusOf = (s: string) => {
        const k = KAMPAR.test(s);
        const l = SUNGAI_LONG.test(s);
        return k === l ? null : k ? "kampar" : "sungaiLong";
    };
    const both = KAMPAR.test(src) && SUNGAI_LONG.test(src);
    const overall = both ? null : campusOf(src) ?? (/sungai-long/.test(agentId) ? "sungaiLong" : /kampar/.test(agentId) ? "kampar" : null);
    return src
        .split("\n")
        .map((line) => {
            const campus = campusOf(line) ?? (KAMPAR.test(line) ? null : overall);
            if (!campus) return line;
            const right = campus === "kampar" ? "3" : "1";
            // Only the last digit differs; keep the rest so tel: links survive.
            return line.replace(HOTLINE, (m) => m.slice(0, -1) + right);
        })
        .join("\n");
}

/**
 * Trimester start dates kept here because the official page drops a year's
 * dates once it is over; without them the model gave one level's date to
 * everyone. Copied from the official intake page while it still listed them.
 */
export const TRIMESTER_DATES = `
VERIFIED TRIMESTER START DATES (copied from UTAR's official intake page; use them when the page below no longer lists that trimester. If the page lists a different date, the page wins):
- October 2026 trimester: Postgraduate 5 October 2026; Foundation 12 October 2026; Undergraduate 26 October 2026 (Kampar) / 27 October 2026 (Sungai Long); Bachelor of Nursing 27 October 2026 (Sungai Long); MBBS (October 2026 intake) 2 November 2026 (tentative when published).
- January 2027 trimester: Postgraduate, Undergraduate and Foundation 25 January 2027.
Never give one level's date to another level.
`;

/** "portal.univ.utar.edu.my", "portal.portal.utar.edu.my": addresses the model makes up. The portal is portal.utar.edu.my. */
export function fixPortalLinks(text: string): string {
    return String(text || "").replace(/\bportal\.(?:[a-z0-9-]+\.)+utar\.edu\.my/gi, "portal.utar.edu.my");
}

/**
 * "KB" can mean our knowledge base (never shown to students) or KB Block at
 * Sungai Long. Only phrases that can only mean the knowledge base are changed.
 */
export function hideKbTalk(text: string): string {
    return String(text || "")
        .replace(/knowledge base/gi, "available information")
        .replace(/\b(the|our|my|this|UTAR)\s+KB\b(?=\s*(?:documents?|files?|store|search|does|doesn|has|contains|says|states|only|did|didn|is missing|[.,;:]|$))/g, "$1 available information")
        .replace(/\bKB (documents?|files?|store|search|evidence|results?)\b/g, "available information");
}

/** Garbled words Gemini has actually produced in answers (QA run, 23 Dec 2026). */
export function fixModelSlips(text: string): string {
    return String(text || "")
        .replace(/\bPostgreSQL\s*\/\s*Postgraduate\b/g, "Postgraduate")
        .replace(/\bPostgender\b/g, "Postgraduate")
        // Table footnote marks: "Undergraduate Programme^".
        .replace(/(\p{L})\^+(?=[\s)）:：,.*|]|$)/gmu, "$1")
        .replace(/\s*\[(WHO TO CONTACT|DIRECT LINKS|LANGUAGE RULE)\]:?/g, "");
}

/**
 * October 2026: undergraduates started on 26 October at Kampar but 27 October
 * at Sungai Long. The model often drops the second date even with both in its
 * evidence, so it is added here when an answer gives only the first.
 */
export function addSungaiLongStart(text: string, campus: string | null = null): string {
    const src = String(text || "");
    if (campus === "kampar" || /\b27\s+(October|Oktober)|10\s*月\s*27\s*日|October 27/.test(src)) return src;
    if (/Nursing|Kejururawatan|护理/.test(src) && !/Undergraduate|Siswazah|本科/i.test(src)) return src;
    return src
        .split("\n")
        .map((line) => {
            if (!/Undergraduate|Siswazah|Ijazah Sarjana Muda|本科/i.test(line) || /pasca/i.test(line)) return line;
            return line
                .replace(/(\*\*)?26 (October|Oktober) 2026(\*\*)?(\s*\(Kampar\))?/, (_m, b, month) => `${b || ""}26 ${month} 2026${b || ""} (Kampar) / ${b || ""}27 ${month} 2026${b || ""} (Sungai Long)`)
                .replace(/(\*\*)?2026年10月26日(\*\*)?/, (_m, b) => `${b || ""}2026年10月26日${b || ""}（金宝）/ ${b || ""}2026年10月27日${b || ""}（双溪龙）`);
        })
        .join("\n");
}
