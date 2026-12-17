import path from "node:path";
import { getSql } from "@/lib/analytics/db";
import { FilePinnedStore, PostgresPinnedStore, findPinnedMatch, pinnedLanguage, pinnedText, type PinnedAnswer, type PinnedStore } from "./pinnedAnswers.ts";

/** The pinned-answer store: Postgres, or a local JSON file when `next dev` runs without a database. */
export function pinnedStore(): PinnedStore | null {
    const sql = getSql();
    if (sql) return new PostgresPinnedStore(sql);
    if (process.env.NODE_ENV !== "production") return new FilePinnedStore(path.resolve(process.cwd(), "../pinned-answers-local.json"));
    return null;
}

/** True on the live site; preview and local runs are "testing". */
export function isLiveSite(): boolean {
    return (process.env.VERCEL_ENV || "development") === "production";
}

// The chat reads pinned answers on every question, so keep them for a few seconds.
const CACHE_MS = 15_000;
let cache: { at: number; list: PinnedAnswer[] } | null = null;

export function clearPinnedCache() {
    cache = null;
}

async function loadPinned(): Promise<PinnedAnswer[]> {
    if (cache && Date.now() - cache.at < CACHE_MS) return cache.list;
    try {
        const list = (await pinnedStore()?.list()) ?? [];
        cache = { at: Date.now(), list };
        return list;
    } catch (err) {
        // Never block the chat: without pinned answers it simply answers as usual.
        console.warn("[pinned] could not load pinned answers:", (err as Error)?.message);
        cache = { at: Date.now(), list: cache?.list ?? [] };
        return cache.list;
    }
}

/** The pinned reply for this question, if one is switched on here and matches. */
export async function findPinnedReply(message: string, language: unknown) {
    const list = await loadPinned();
    if (!list.length) return null;
    const match = findPinnedMatch(message, list, { live: isLiveSite() });
    if (!match) return null;
    const text = pinnedText(match.answer, pinnedLanguage(message, language));
    return text ? { answer: match.answer, text, score: match.score } : null;
}
