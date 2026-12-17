/**
 * Student feedback (thumbs up / down on an answer), kept in Postgres so the
 * admin can review it at /admin/feedback. The Google Sheet still gets a copy.
 *
 * - The question and comment are masked like chat questions (emails, IC and
 *   phone numbers); the bot's answer is stored as shown.
 * - Screenshots live in their own table so listing feedback stays fast.
 * - Rows imported from the old Sheet carry import_key, so re-running the
 *   import never duplicates them, and screenshot_url (the Drive link).
 */
import fs from "node:fs";
import type postgres from "postgres";
import { maskPersonalData } from "./analytics/mask.ts";

type Sql = ReturnType<typeof postgres>;

export type Rating = "like" | "dislike";
export type FeedbackStatus = "open" | "resolved" | "ignored";
export const FEEDBACK_STATUSES: FeedbackStatus[] = ["open", "resolved", "ignored"];

export type FeedbackInput = {
    rating: Rating;
    question: string;
    answer: string;
    comment: string;
    agentId: string;
    agentLabel: string;
    storeName: string;
    sourceMode: string;
    citations: string[];
    sessionId: string | null;
};

export type Feedback = FeedbackInput & {
    id: number;
    createdAt: string;
    env: string;
    status: FeedbackStatus;
    note: string;
    source: "chat" | "sheet";
    hasScreenshot: boolean;
    screenshotUrl: string | null;
};

export const LIMITS = {
    question: 2000,
    answer: 20000,
    comment: 2000,
    note: 2000,
    citations: 20,
    label: 200,
    /** A JPEG of one answer is ~100-400 KB; anything far bigger is dropped, not stored. */
    screenshotChars: 2_000_000,
    /** Whole request body; the Vercel limit is 4.5 MB. */
    bodyChars: 3_000_000,
    perTenMinutes: 10,
    perDay: 60,
};

const SESSION_ID_RE = /^[A-Za-z0-9-]{8,64}$/;
const SCREENSHOT_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

/** Clean a submission from the chat page. Pure. */
export function sanitizeFeedback(body: any): { input: FeedbackInput; screenshot: string | null } | { error: string } {
    const r = String(body?.rating ?? "").toLowerCase();
    if (r !== "like" && r !== "dislike") return { error: "rating must be like or dislike" };
    const question = str(body?.userQuery ?? body?.question, LIMITS.question);
    const answer = str(body?.responseText ?? body?.answer, LIMITS.answer);
    if (!question && !answer) return { error: "Nothing to give feedback on." };
    const rawShot = String(body?.screenshotBase64 ?? "");
    const screenshot = rawShot && rawShot.length <= LIMITS.screenshotChars && SCREENSHOT_RE.test(rawShot) ? rawShot : null;
    const session = String(body?.sessionId ?? "");
    return {
        input: {
            rating: r,
            question: maskPersonalData(question).slice(0, LIMITS.question),
            answer,
            comment: maskPersonalData(str(body?.comment, LIMITS.comment)),
            agentId: str(body?.selectedAgentId, LIMITS.label) || "general",
            agentLabel: str(body?.selectedAgentLabel, LIMITS.label),
            storeName: str(body?.storeDisplayName, LIMITS.label),
            sourceMode: str(body?.sourceMode, 40) || "none",
            citations: (Array.isArray(body?.citations) ? body.citations : [])
                .slice(0, LIMITS.citations)
                .map((c: unknown) => str(c, 500))
                .filter(Boolean),
            sessionId: SESSION_ID_RE.test(session) ? session : null,
        },
        screenshot,
    };
}

export type ListFilter = { rating?: Rating | "all"; status?: FeedbackStatus | "all"; env?: string | "all"; limit?: number };

export interface FeedbackStore {
    add(input: FeedbackInput, opts: { env: string; ipHash: string; screenshot: string | null }): Promise<number>;
    /** Feedback from this visitor in the last N minutes (rate limit). */
    recentFrom(ipHash: string, minutes: number): Promise<number>;
    list(filter: ListFilter): Promise<Feedback[]>;
    counts(env: string | "all"): Promise<{ open: number; dislikes7d: number; likes7d: number }>;
    screenshot(id: number): Promise<string | null>;
    update(id: number, patch: { status?: FeedbackStatus; note?: string }): Promise<boolean>;
    /** Imported Sheet rows; returns how many were new. */
    importRows(rows: ImportRow[]): Promise<number>;
}

export type ImportRow = FeedbackInput & {
    createdAt: string;
    env: string;
    status: FeedbackStatus;
    note: string;
    screenshotUrl: string | null;
    importKey: string;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS feedback (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    env TEXT NOT NULL DEFAULT 'development',
    rating TEXT NOT NULL,
    question TEXT NOT NULL DEFAULT '',
    answer TEXT NOT NULL DEFAULT '',
    comment TEXT NOT NULL DEFAULT '',
    agent_id TEXT,
    agent_label TEXT,
    store_name TEXT,
    source_mode TEXT,
    citations JSONB NOT NULL DEFAULT '[]'::jsonb,
    session_id TEXT,
    ip_hash TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    note TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'chat',
    screenshot_url TEXT,
    import_key TEXT UNIQUE,
    updated_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS feedback_env_created_idx ON feedback (env, created_at DESC);
CREATE INDEX IF NOT EXISTS feedback_ip_created_idx ON feedback (ip_hash, created_at);
CREATE TABLE IF NOT EXISTS feedback_screenshots (
    feedback_id BIGINT PRIMARY KEY REFERENCES feedback(id) ON DELETE CASCADE,
    data TEXT NOT NULL
);`;

const fromRow = (r: any): Feedback => ({
    id: Number(r.id),
    createdAt: new Date(r.created_at).toISOString(),
    env: r.env,
    rating: r.rating,
    question: r.question,
    answer: r.answer,
    comment: r.comment,
    agentId: r.agent_id ?? "",
    agentLabel: r.agent_label ?? "",
    storeName: r.store_name ?? "",
    sourceMode: r.source_mode ?? "",
    citations: typeof r.citations === "string" ? JSON.parse(r.citations) : (r.citations ?? []),
    sessionId: r.session_id ?? null,
    status: r.status,
    note: r.note ?? "",
    source: r.source === "sheet" ? "sheet" : "chat",
    hasScreenshot: Boolean(r.has_screenshot),
    screenshotUrl: r.screenshot_url ?? null,
});

export class PostgresFeedbackStore implements FeedbackStore {
    private ready: Promise<unknown> | null = null;
    private sql: Sql;
    constructor(sql: Sql) {
        this.sql = sql;
    }
    private schema() {
        return (this.ready ??= this.sql.unsafe(SCHEMA).catch((err) => {
            this.ready = null;
            throw err;
        }));
    }
    async add(i: FeedbackInput, o: { env: string; ipHash: string; screenshot: string | null }) {
        await this.schema();
        const [row] = await this.sql`
            INSERT INTO feedback (env, rating, question, answer, comment, agent_id, agent_label, store_name, source_mode, citations, session_id, ip_hash)
            VALUES (${o.env}, ${i.rating}, ${i.question}, ${i.answer}, ${i.comment}, ${i.agentId}, ${i.agentLabel}, ${i.storeName},
                    ${i.sourceMode}, ${this.sql.json(i.citations)}, ${i.sessionId}, ${o.ipHash})
            RETURNING id`;
        const id = Number(row.id);
        if (o.screenshot) await this.sql`INSERT INTO feedback_screenshots (feedback_id, data) VALUES (${id}, ${o.screenshot})`;
        return id;
    }
    async recentFrom(ipHash: string, minutes: number) {
        await this.schema();
        const [row] = await this.sql`
            SELECT count(*)::int AS n FROM feedback
            WHERE ip_hash = ${ipHash} AND created_at > now() - make_interval(mins => ${minutes})`;
        return row.n;
    }
    async list(f: ListFilter) {
        await this.schema();
        const s = this.sql;
        const rows = await s`
            SELECT f.*, (sc.feedback_id IS NOT NULL) AS has_screenshot
            FROM feedback f LEFT JOIN feedback_screenshots sc ON sc.feedback_id = f.id
            WHERE true
              ${f.rating && f.rating !== "all" ? s`AND f.rating = ${f.rating}` : s``}
              ${f.status && f.status !== "all" ? s`AND f.status = ${f.status}` : s``}
              ${f.env && f.env !== "all" ? s`AND f.env = ${f.env}` : s``}
            ORDER BY f.created_at DESC
            LIMIT ${Math.min(Math.max(f.limit ?? 200, 1), 1000)}`;
        return rows.map(fromRow);
    }
    async counts(env: string | "all") {
        await this.schema();
        const s = this.sql;
        const [row] = await s`
            SELECT
              count(*) FILTER (WHERE rating = 'dislike' AND status = 'open')::int AS open,
              count(*) FILTER (WHERE rating = 'dislike' AND created_at > now() - interval '7 days')::int AS dislikes7d,
              count(*) FILTER (WHERE rating = 'like' AND created_at > now() - interval '7 days')::int AS likes7d
            FROM feedback ${env !== "all" ? s`WHERE env = ${env}` : s``}`;
        return { open: row.open, dislikes7d: row.dislikes7d, likes7d: row.likes7d };
    }
    async screenshot(id: number) {
        await this.schema();
        const [row] = await this.sql`SELECT data FROM feedback_screenshots WHERE feedback_id = ${id}`;
        return row?.data ?? null;
    }
    async update(id: number, p: { status?: FeedbackStatus; note?: string }) {
        await this.schema();
        const rows = await this.sql`
            UPDATE feedback SET
              status = COALESCE(${p.status ?? null}, status),
              note = COALESCE(${p.note ?? null}, note),
              updated_at = now()
            WHERE id = ${id} RETURNING id`;
        return rows.length > 0;
    }
    async importRows(rows: ImportRow[]) {
        await this.schema();
        let added = 0;
        for (const r of rows) {
            const res = await this.sql`
                INSERT INTO feedback (created_at, env, rating, question, answer, comment, agent_id, agent_label, store_name, source_mode,
                                      citations, session_id, status, note, source, screenshot_url, import_key)
                VALUES (${r.createdAt}, ${r.env}, ${r.rating}, ${r.question}, ${r.answer}, ${r.comment}, ${r.agentId}, ${r.agentLabel},
                        ${r.storeName}, ${r.sourceMode}, ${this.sql.json(r.citations)}, ${r.sessionId}, ${r.status}, ${r.note}, 'sheet',
                        ${r.screenshotUrl}, ${r.importKey})
                ON CONFLICT (import_key) DO NOTHING RETURNING id`;
            added += res.length;
        }
        return added;
    }
}

/** Local testing without a database: a JSON file next to the project. */
export class FileFeedbackStore implements FeedbackStore {
    private file: string;
    constructor(file: string) {
        this.file = file;
    }
    private read(): { rows: (Feedback & { ipHash?: string; importKey?: string; screenshot?: string | null })[] } {
        try {
            return JSON.parse(fs.readFileSync(this.file, "utf8"));
        } catch {
            return { rows: [] };
        }
    }
    private write(d: ReturnType<FileFeedbackStore["read"]>) {
        fs.writeFileSync(this.file, JSON.stringify(d, null, 1));
    }
    private nextId(d: ReturnType<FileFeedbackStore["read"]>) {
        return d.rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    }
    async add(i: FeedbackInput, o: { env: string; ipHash: string; screenshot: string | null }) {
        const d = this.read();
        const id = this.nextId(d);
        d.rows.push({ ...i, id, createdAt: new Date().toISOString(), env: o.env, status: "open", note: "", source: "chat", hasScreenshot: Boolean(o.screenshot), screenshotUrl: null, ipHash: o.ipHash, screenshot: o.screenshot });
        this.write(d);
        return id;
    }
    async recentFrom(ipHash: string, minutes: number) {
        const since = Date.now() - minutes * 60_000;
        return this.read().rows.filter((r) => r.ipHash === ipHash && Date.parse(r.createdAt) > since).length;
    }
    async list(f: ListFilter) {
        return this.read()
            .rows.filter((r) => (!f.rating || f.rating === "all" || r.rating === f.rating) && (!f.status || f.status === "all" || r.status === f.status) && (!f.env || f.env === "all" || r.env === f.env))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, f.limit ?? 200)
            .map(({ ipHash, importKey, screenshot, ...r }) => r);
    }
    async counts(env: string | "all") {
        const week = Date.now() - 7 * 86_400_000;
        const rows = this.read().rows.filter((r) => env === "all" || r.env === env);
        return {
            open: rows.filter((r) => r.rating === "dislike" && r.status === "open").length,
            dislikes7d: rows.filter((r) => r.rating === "dislike" && Date.parse(r.createdAt) > week).length,
            likes7d: rows.filter((r) => r.rating === "like" && Date.parse(r.createdAt) > week).length,
        };
    }
    async screenshot(id: number) {
        return this.read().rows.find((r) => r.id === id)?.screenshot ?? null;
    }
    async update(id: number, p: { status?: FeedbackStatus; note?: string }) {
        const d = this.read();
        const r = d.rows.find((x) => x.id === id);
        if (!r) return false;
        if (p.status) r.status = p.status;
        if (p.note !== undefined) r.note = p.note;
        this.write(d);
        return true;
    }
    async importRows(rows: ImportRow[]) {
        const d = this.read();
        let added = 0;
        for (const r of rows) {
            if (d.rows.some((x) => x.importKey === r.importKey)) continue;
            const { importKey, ...rest } = r;
            d.rows.push({ ...rest, id: this.nextId(d), source: "sheet", hasScreenshot: false, importKey });
            added++;
        }
        this.write(d);
        return added;
    }
}

/* ---------- daily email ---------- */

const oneLine = (s: string, max: number) => {
    const t = String(s || "").replace(/\s+/g, " ").trim();
    return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** The daily email listing new thumbs-down feedback, or null when there is none. Pure. */
export function feedbackDigest(rows: Feedback[], opts: { likes: number; open: number; adminUrl: string }): { subject: string; text: string } | null {
    const dislikes = rows.filter((r) => r.rating === "dislike");
    if (!dislikes.length) return null;
    const n = dislikes.length;
    const subject = `UTARCHAT: ${n} new thumbs-down in the last day`;
    const items = dislikes.map((r, i) =>
        [
            `${i + 1}. ${oneLine(r.question, 200) || "(no question)"}`,
            `   Office: ${r.agentLabel || r.agentId}  |  Answered from: ${r.sourceMode}`,
            r.comment ? `   Comment: ${oneLine(r.comment, 300)}` : "   Comment: (none)",
            `   Answer began: ${oneLine(r.answer, 160)}`,
        ].join("\n")
    );
    const text = [
        `${n} answer${n === 1 ? " was" : "s were"} given a thumbs-down in the last 24 hours${opts.likes ? `, and ${opts.likes} got a thumbs-up` : ""}.`,
        items.join("\n\n"),
        `Open thumbs-down feedback in total: ${opts.open}.`,
        `Review, add notes and mark as resolved: ${opts.adminUrl}`,
        "This email is sent once a day, only when there is new thumbs-down feedback.",
    ].join("\n\n");
    return { subject, text };
}
