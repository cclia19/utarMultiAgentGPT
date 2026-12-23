/**
 * "Which party should I vote for?" gets one fixed, neutral line. The model
 * compared parties, and once read its own instruction back to the student.
 * Pure, unit tested.
 */
const ASKS =
    /\b(which|what|who|best|better|should i|recommend)\b.*\b(political part(y|ies)|vote for|(pru|ge)\s?-?\s?1[5-9])\b|\b(political part(y|ies))\b.*\b(best|better|support|join|vote)\b|\b(undi|sokong)\s+(parti|siapa|calon)\b|\bparti (politik )?mana\b|(投票给|投给)(谁|哪)|(哪个|哪一个)政党/i;
/** Campus elections are UTAR business. */
const CAMPUS = /\b(src|student representative|campus election|club|society|committee|majlis perwakilan)\b|学生(代表|会)/i;

export function politicsReply(message: string, language: unknown): string | null {
    const m = String(message || "");
    if (!ASKS.test(m) || CAMPUS.test(m)) return null;
    if (language === "zh" || /[\u4e00-\u9fff]/.test(m)) return "这个由你自己决定！不过关于 UTAR 的任何问题，我都很乐意帮忙。😊";
    if (language === "ms" || /\b(undi|parti|sokong)\b/i.test(m)) return "Yang itu terpulang kepada anda! Tetapi saya sedia membantu dengan apa-apa sahaja tentang UTAR. 😊";
    return "That one is yours to decide! But I'm happy to help with anything about UTAR. 😊";
}
