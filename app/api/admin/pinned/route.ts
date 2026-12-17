import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/kb/server";
import { ORG_UNITS } from "@/lib/orgUnits";
import { findPinnedMatch, pinnedLanguage, pinnedText, sanitizePinned } from "@/lib/pinnedAnswers";
import { clearPinnedCache, isLiveSite, pinnedStore } from "@/lib/pinnedServer";

export const dynamic = "force-dynamic";

async function guard(req: NextRequest) {
    const user = await currentUser(req);
    if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    if (!user.admin) return { error: NextResponse.json({ error: "Only the UTARCHAT admin can do this." }, { status: 403 }) };
    const store = pinnedStore();
    if (!store) return { error: NextResponse.json({ error: "DATABASE_URL is not set: pinned answers cannot be stored." }, { status: 503 }) };
    return { store };
}

/** Admin: every pinned answer, the departments to answer as, and where this page is running. */
export async function GET(req: NextRequest) {
    const g = await guard(req);
    if (g.error) return g.error;
    return NextResponse.json({
        pinned: await g.store.list(),
        departments: ORG_UNITS.filter((u: any) => u.enabledForChat).map((u: any) => ({ id: u.id, name: u.name })),
        liveSite: isLiveSite(),
    });
}

/**
 * POST { action, ... }
 *   save   { pinned }    create or update
 *   delete { id }
 *   try    { question, language }  which pinned answer this question would get (all statuses)
 */
export async function POST(req: NextRequest) {
    const g = await guard(req);
    if (g.error) return g.error;
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    if (action === "save") {
        const p = sanitizePinned(body?.pinned);
        if ("error" in p) return NextResponse.json({ error: p.error }, { status: 400 });
        await g.store.save(p);
        clearPinnedCache();
        return NextResponse.json({ ok: true, pinned: p });
    }
    if (action === "delete") {
        await g.store.remove(String(body?.id ?? ""));
        clearPinnedCache();
        return NextResponse.json({ ok: true });
    }
    if (action === "try") {
        const question = String(body?.question ?? "").slice(0, 500);
        const list = await g.store.list();
        const match = findPinnedMatch(question, list, { live: isLiveSite(), includeInactive: true });
        if (!match) return NextResponse.json({ match: null });
        return NextResponse.json({
            match: {
                id: match.answer.id,
                title: match.answer.title,
                status: match.answer.status,
                score: Math.round(match.score * 100),
                example: match.example,
                language: pinnedLanguage(question, body?.language),
                text: pinnedText(match.answer, pinnedLanguage(question, body?.language)),
            },
        });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
