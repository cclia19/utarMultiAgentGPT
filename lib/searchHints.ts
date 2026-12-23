/**
 * Words students use that UTAR's documents don't. Each hint is added to the
 * knowledge-base search so the model connects the question to the document
 * that answers it, instead of replying "not in the documents" and falling
 * back to a web search that guesses.
 *
 * Add one when feedback shows a question missing a document that does cover it.
 * Pure, unit tested.
 */
export const SEARCH_HINTS: { match: RegExp; hint: string }[] = [
    {
        // Feedback 9 Dec 2026: "how to book Toyota Avanza / box van in Kampar" got web answers;
        // the DGS document only says "UTAR vehicle".
        match: /\b(avanza|box\s*-?van|boxvan|vans?|mpv|lorry|lori|car|cars|kereta|driver|vehicles?|kenderaan)\b/i,
        hint: 'UTAR\'s documents call Avanza, van, box van, MPV, car and lorry bookings "UTAR vehicle" bookings. Use the "Procedures for Booking of UTAR Vehicle" document (form FM-DGS-100) for these, and the UTAR bus booking procedure only for buses.',
    },
    {
        // QA run 23 Dec 2026: an emergency question must never end in "please check with DSS".
        match: /\b(aed|defibrillators?)\b/i,
        hint: "Verified fact you may state: at Sungai Long Campus the AED is on the Ground Floor of KB Block (Student Affairs FAQ; map: https://dss.sl.utar.edu.my/AED_Location.php). In an emergency call 999 and the campus DSS hotline.",
    },
];

/** The hints that apply to this question (empty when none). */
export function searchHintsFor(message: string): string[] {
    const m = String(message || "");
    return SEARCH_HINTS.filter((h) => h.match.test(m)).map((h) => h.hint);
}

/**
 * Abbreviations the router misreads, written out before anything else sees the
 * question. Live log 10 Dec 2026: "im from fsc" was read as Foundation in Science.
 */
export function expandUtarTerms(message: string): string {
    return String(message || "").replace(/\bfsc\b(?!\s*\))/gi, "Faculty of Science (FSc)");
}
