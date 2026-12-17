/**
 * Pinned answers: fixed, admin-approved replies for chosen questions (e.g. the
 * launch-event demo script). Edited at /admin/pinned.
 *
 * - Each pinned answer has example questions (any language, one per line),
 *   answer text in English / Bahasa Melayu / 中文, the department it answers as,
 *   and a status: "off", "test" (local and preview only) or "live" (everywhere).
 *   Preview and the live site share one database, so "test" lets the admin
 *   rehearse on the preview without students seeing it.
 * - A question matches when it is close enough to any example (word overlap,
 *   so small rewordings still match; Chinese uses character pairs).
 */
import type { Sql } from "postgres";
import fs from "node:fs";

export type PinnedStatus = "off" | "test" | "live";
export type PinnedLang = "en" | "ms" | "zh";

export type PinnedAnswer = {
    id: string;
    title: string;
    examples: string[];
    answers: Record<PinnedLang, string>;
    agentId: string;
    status: PinnedStatus;
    updatedAt: string;
};

export const MATCH_THRESHOLD = 0.6;

// ---------- pure helpers ----------

const STOPWORDS = new Set(
    (
        // English
        "a an the and or but of to in on at for from by with about into our your my their we i you they he she it is are was were be been am " +
        "do does did can could may might should would will shall how what when where which who whom why there here this that these those " +
        "any some please hi hello hey me us them its his her as if so than then just also get got " +
        // Bahasa Melayu
        "saya kami kita anda awak dia mereka yang dan atau di ke dari untuk dengan pada ini itu ada adakah apa apakah bagaimana bila bilakah " +
        "mana manakah siapa boleh tak tidak ya ialah adalah akan sudah telah juga lagi kah lah"
    ).split(/\s+/)
);

function stem(word: string): string {
    if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
    if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
    if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
    return word;
}

/** Content words (Latin script) and character pairs (Chinese) of a question. Pure. */
export function questionTokens(text: string): Set<string> {
    const t = String(text || "").toLowerCase();
    const out = new Set<string>();
    for (const w of t.match(/[a-z0-9]+/g) || []) {
        if (STOPWORDS.has(w)) continue;
        out.add(stem(w));
    }
    for (const run of t.match(/[一-鿿]+/g) || []) {
        if (run.length === 1) out.add(run);
        for (let i = 0; i + 1 < run.length; i++) out.add(run.slice(i, i + 2));
    }
    return out;
}

/** 0..1 overlap of two questions (Dice coefficient on content tokens). Pure. */
export function questionSimilarity(a: string, b: string): number {
    const A = questionTokens(a);
    const B = questionTokens(b);
    if (A.size === 0 || B.size === 0) return 0;
    let common = 0;
    for (const x of A) if (B.has(x)) common++;
    return (2 * common) / (A.size + B.size);
}

/** Is this pinned answer switched on where the code is running? Pure. */
export function isActive(p: Pick<PinnedAnswer, "status">, live: boolean): boolean {
    return p.status === "live" || (p.status === "test" && !live);
}

/** The best-matching active pinned answer, with its score. Pure. */
export function findPinnedMatch(
    message: string,
    pinned: PinnedAnswer[],
    opts: { live: boolean; threshold?: number; includeInactive?: boolean }
): { answer: PinnedAnswer; score: number; example: string } | null {
    if (questionTokens(message).size < 2) return null;
    const threshold = opts.threshold ?? MATCH_THRESHOLD;
    let best: { answer: PinnedAnswer; score: number; example: string } | null = null;
    for (const p of pinned) {
        if (!opts.includeInactive && !isActive(p, opts.live)) continue;
        for (const example of p.examples) {
            const score = questionSimilarity(message, example);
            if (score >= threshold && (!best || score > best.score)) best = { answer: p, score, example };
        }
    }
    return best;
}

/** Which language to answer in: the one picked on the chat page, else the question's. Pure. */
export function pinnedLanguage(message: string, chosen: unknown): PinnedLang {
    const c = String(chosen || "");
    if (c === "en" || c === "ms" || c === "zh") return c;
    const t = String(message || "");
    if ((t.match(/[一-鿿]/g) || []).length >= 2) return "zh";
    const malay = (t.match(/\b(bagaimana|macam mana|boleh|kami|saya|untuk|apakah|bilakah|acara|meminjam|tempah|peralatan|pelajar|universiti)\b/gi) || []).length;
    return malay >= 2 ? "ms" : "en";
}

/** The answer text in that language, falling back to English, then any filled-in language. Pure. */
export function pinnedText(p: PinnedAnswer, lang: PinnedLang): string {
    return (p.answers[lang] || p.answers.en || p.answers.ms || p.answers.zh || "").trim();
}

/** Cleans what the admin page sends. Pure. */
export function sanitizePinned(input: any, now = new Date()): PinnedAnswer | { error: string } {
    const title = String(input?.title ?? "").trim().slice(0, 120);
    const examples = String(Array.isArray(input?.examples) ? input.examples.join("\n") : input?.examples ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30)
        .map((s) => s.slice(0, 300));
    const answers = {
        en: String(input?.answers?.en ?? "").slice(0, 6000),
        ms: String(input?.answers?.ms ?? "").slice(0, 6000),
        zh: String(input?.answers?.zh ?? "").slice(0, 6000),
    };
    const status: PinnedStatus = ["off", "test", "live"].includes(input?.status) ? input.status : "off";
    if (!title) return { error: "Give it a short name." };
    if (!examples.length) return { error: "Add at least one example question." };
    if (!answers.en.trim() && !answers.ms.trim() && !answers.zh.trim()) return { error: "Write the answer in at least one language." };
    if (examples.some((e) => questionTokens(e).size < 2)) return { error: "Each example question needs at least two meaningful words." };
    const id = /^[a-z0-9-]{4,40}$/.test(String(input?.id ?? "")) ? String(input.id) : `p-${now.getTime().toString(36)}`;
    return { id, title, examples, answers, agentId: String(input?.agentId || "general").slice(0, 60), status, updatedAt: now.toISOString() };
}

// ---------- storage ----------

export interface PinnedStore {
    list(): Promise<PinnedAnswer[]>;
    save(p: PinnedAnswer): Promise<void>;
    remove(id: string): Promise<void>;
}

const SCHEMA = `CREATE TABLE IF NOT EXISTS pinned_answers (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

export class PostgresPinnedStore implements PinnedStore {
    private ready: Promise<unknown> | null = null;
    private sql: Sql;
    constructor(sql: Sql) {
        this.sql = sql;
    }
    private schema() {
        return (this.ready ??= this.sql.unsafe(SCHEMA));
    }
    async list() {
        await this.schema();
        const rows = await this.sql`SELECT data FROM pinned_answers ORDER BY updated_at DESC`;
        return rows.map((r: any) => (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as PinnedAnswer);
    }
    async save(p: PinnedAnswer) {
        await this.schema();
        await this.sql`
            INSERT INTO pinned_answers (id, data, updated_at) VALUES (${p.id}, ${this.sql.json(p as any)}, now())
            ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
    }
    async remove(id: string) {
        await this.schema();
        await this.sql`DELETE FROM pinned_answers WHERE id = ${id}`;
    }
}

/** Local testing without a database: a JSON file next to the project. */
export class FilePinnedStore implements PinnedStore {
    private file: string;
    constructor(file: string) {
        this.file = file;
    }
    private read(): PinnedAnswer[] {
        try {
            return JSON.parse(fs.readFileSync(this.file, "utf8"));
        } catch {
            return [];
        }
    }
    async list() {
        return this.read().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    async save(p: PinnedAnswer) {
        const all = this.read().filter((x) => x.id !== p.id);
        fs.writeFileSync(this.file, JSON.stringify([...all, p], null, 2));
    }
    async remove(id: string) {
        fs.writeFileSync(this.file, JSON.stringify(this.read().filter((x) => x.id !== id), null, 2));
    }
}
