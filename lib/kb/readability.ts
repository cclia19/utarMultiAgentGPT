/**
 * Is a document's text something File Search can read? The July 2026 DGS
 * Kampar import stored program output (each line quoted, with literal "\r\n"
 * escapes) instead of the document, and none of it could ever be retrieved.
 * This catches that and the other usual ways a file arrives unreadable.
 * Returns a plain-language reason, or null when the text looks fine. Pure.
 */
export function unreadableReason(text: string): string | null {
    const t = String(text || "");
    const body = t.replace(/^#.*$/m, "").trim(); // ignore the title line the converter adds
    if (body.length < 80) {
        return "almost no text could be read from this file. If it is a scan or a picture, upload the original Word or text-based PDF instead.";
    }
    const per1k = (re: RegExp) => ((body.match(re) ?? []).length * 1000) / body.length;

    // Literal escape sequences (\r\n, \n, \t, é) mean the file holds code output, not the document.
    if (per1k(/\\[rnt]|\\u[0-9a-f]{4}/gi) > 3) {
        return "the text is full of escape codes such as \\r\\n, so it was saved by a program rather than exported as a document. Upload the original Word or PDF file.";
    }
    // Every line wrapped in quotes, list brackets: a Python/JSON list dumped as text.
    const lines = body.split(/\r?\n/).filter((l) => l.trim());
    const quoted = lines.filter((l) => /^\s*[\["']|['"],?\s*\]?\s*$/.test(l)).length;
    if (lines.length >= 10 && quoted / lines.length > 0.6) {
        return "most lines are wrapped in quotes, so the file holds a program's data rather than the document. Upload the original Word or PDF file.";
    }
    // Broken encoding.
    if (per1k(/�|Ã.|â€/g) > 5) {
        return "the text has broken characters (wrong encoding). Save the file again as Word or PDF and upload that.";
    }
    // Letters spaced out one per word ("U T A R"), typical of some PDF exports.
    const words = body.split(/\s+/).filter(Boolean);
    if (words.length >= 50 && words.filter((w) => /^\p{L}$/u.test(w)).length / words.length > 0.4) {
        return "the letters are split apart (e.g. \"U T A R\"), so words cannot be searched. Export the PDF again from Word, or upload the Word file.";
    }
    // Mostly symbols or numbers.
    if (body.length > 300 && (body.match(/\p{L}/gu) ?? []).length / body.length < 0.35) {
        return "the file is mostly symbols or numbers, not readable text. Check that you chose the right file.";
    }
    return null;
}
