import { NextRequest, NextResponse } from "next/server";
import { currentEnv, ensureSchema, getSql } from "@/lib/analytics/db";
import { currentUser } from "@/lib/kb/server";
import { FEEDBACK_STATUSES, LIMITS, type FeedbackStatus } from "@/lib/feedback";
import { feedbackStore } from "@/lib/feedbackServer";

export const dynamic = "force-dynamic";

async function guard(req: NextRequest) {
    const user = await currentUser(req);
    if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    if (!user.admin) return { error: NextResponse.json({ error: "Only the UTARCHAT admin can see feedback." }, { status: 403 }) };
    const store = feedbackStore();
    if (!store) return { error: NextResponse.json({ error: "DATABASE_URL is not set: feedback cannot be read." }, { status: 503 }) };
    return { store };
}

/**
 * Admin:
 *   GET ?rating=&status=&env=        feedback list and counts
 *   GET ?screenshot=<id>             the screenshot image
 *   GET ?session=<sessionId>         the questions asked in that chat (masked, from the usage log)
 */
export async function GET(req: NextRequest) {
    const g = await guard(req);
    if (g.error) return g.error;
    const q = req.nextUrl.searchParams;

    const shotId = Number(q.get("screenshot"));
    if (shotId) {
        const data = await g.store.screenshot(shotId);
        const m = data && /^data:(image\/[a-z]+);base64,(.+)$/.exec(data);
        if (!m) return NextResponse.json({ error: "No screenshot" }, { status: 404 });
        return new NextResponse(Buffer.from(m[2], "base64"), { headers: { "Content-Type": m[1], "Cache-Control": "private, max-age=3600" } });
    }

    const session = q.get("session");
    if (session) {
        const sql = getSql();
        if (!sql || !/^[A-Za-z0-9-]{8,64}$/.test(session)) return NextResponse.json({ turns: [] });
        await ensureSchema(sql);
        const rows = await sql`
            SELECT created_at, question_masked, agent_label, source_mode, status
            FROM chat_events WHERE session_id = ${session} ORDER BY created_at ASC LIMIT 50`;
        return NextResponse.json({
            turns: rows.map((r: any) => ({ at: new Date(r.created_at).toISOString(), question: r.question_masked, office: r.agent_label, sourceMode: r.source_mode, status: r.status })),
        });
    }

    const env = currentEnv();
    const pick = <T extends string>(v: string | null, allowed: readonly T[], fallback: T | "all"): T | "all" => (v === "all" ? "all" : allowed.includes(v as T) ? (v as T) : fallback);
    const envFilter = q.get("env") || (env === "production" ? "production" : "all");
    const filter = {
        rating: pick(q.get("rating"), ["like", "dislike"] as const, "all"),
        status: pick(q.get("status"), FEEDBACK_STATUSES, "all"),
        env: envFilter,
        limit: 500,
    };
    const [items, counts] = await Promise.all([g.store.list(filter), g.store.counts(envFilter)]);
    return NextResponse.json({ items, counts, filter, siteEnv: env });
}

/** POST { id, status?, note? } */
export async function POST(req: NextRequest) {
    const g = await guard(req);
    if (g.error) return g.error;
    const body = await req.json().catch(() => ({}));
    const id = Number(body?.id);
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    const status = FEEDBACK_STATUSES.includes(body?.status) ? (body.status as FeedbackStatus) : undefined;
    const note = typeof body?.note === "string" ? body.note.slice(0, LIMITS.note) : undefined;
    if (!status && note === undefined) return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
    const ok = await g.store.update(id, { status, note });
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
