import { NextRequest, NextResponse } from "next/server";
import { DASHBOARD_COOKIE, DASHBOARD_COOKIE_MAX_AGE, dashboardEnabled, passwordMatches, sessionToken } from "@/lib/analytics/auth";
import { KB_COOKIE, KB_SESSION_DAYS, signIn, signSession } from "@/lib/kb/accounts";
import { accountStore } from "@/lib/kb/server";

export const dynamic = "force-dynamic";

const cookie = (maxAge: number) => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge });
const slow = () => new Promise((r) => setTimeout(r, 800)); // slows down guessing

/**
 * POST { username, password }. Username "admin" (or empty) uses the dashboard
 * password; any other username is a department account (lib/kb/accounts.ts).
 */
export async function POST(req: NextRequest) {
    const body = await req.json().catch(() => ({}));
    const username = String(body?.username ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!username || username === "admin") {
        if (!dashboardEnabled()) return NextResponse.json({ error: "Admin sign-in is not configured." }, { status: 503 });
        if (!passwordMatches(password)) {
            await slow();
            return NextResponse.json({ error: "Wrong username or password." }, { status: 401 });
        }
        const res = NextResponse.json({ ok: true, admin: true });
        res.cookies.set(DASHBOARD_COOKIE, sessionToken() as string, cookie(DASHBOARD_COOKIE_MAX_AGE));
        res.cookies.set(KB_COOKIE, "", cookie(0));
        return res;
    }

    const store = accountStore();
    if (!store) return NextResponse.json({ error: "DATABASE_URL is not set." }, { status: 503 });
    const result = await signIn(store, username, password);
    if (!result.ok) {
        await slow();
        return NextResponse.json({ error: result.error }, { status: 401 });
    }
    const session = signSession(result.account.username);
    if (!session) return NextResponse.json({ error: "Sign-in is not configured (no session secret)." }, { status: 503 });
    const res = NextResponse.json({ ok: true, admin: false });
    res.cookies.set(KB_COOKIE, session, cookie(KB_SESSION_DAYS * 86400));
    res.cookies.set(DASHBOARD_COOKIE, "", cookie(0));
    return res;
}

export async function DELETE() {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(KB_COOKIE, "", cookie(0));
    res.cookies.set(DASHBOARD_COOKIE, "", cookie(0));
    return res;
}
