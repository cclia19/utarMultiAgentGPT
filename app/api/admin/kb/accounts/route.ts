import { NextRequest, NextResponse } from "next/server";
import { ADMIN_MANAGED_UNITS, defaultUsername, generatePassword, hashPassword, verifyPassword, weakPasswordReason, type KbAccount } from "@/lib/kb/accounts";
import { kbGuard, kbUnits } from "@/lib/kb/server";

export const dynamic = "force-dynamic";

/** Admin: every department with its account (never the password hash). */
export async function GET(req: NextRequest) {
    const guard = await kbGuard(req, { adminOnly: true });
    if (guard.error) return guard.error;
    const accounts = await guard.accounts.list();
    const byUnit = new Map(accounts.flatMap((a) => a.unitIds.map((u) => [u, a] as const)));
    return NextResponse.json({
        departments: kbUnits().map((u) => {
            const a = byUnit.get(u.id);
            return {
                unitId: u.id,
                name: u.name,
                shortLabel: u.shortLabel,
                username: a?.username ?? defaultUsername(u.id),
                exists: Boolean(a),
                disabled: a?.disabled ?? false,
                createdAt: a?.createdAt,
                passwordSetAt: a?.passwordSetAt,
                lastLoginAt: a?.lastLoginAt,
            };
        }),
    });
}

/**
 * POST { action, ... }
 *   create | reset  { unitId }   admin: new random password, returned once
 *   disable | enable { unitId }  admin
 *   change { current, next }     a department changes its own password
 */
export async function POST(req: NextRequest) {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    if (action === "change") {
        const guard = await kbGuard(req);
        if (guard.error) return guard.error;
        if (guard.user.admin) return NextResponse.json({ error: "The admin password is the dashboard password (set on Vercel)." }, { status: 400 });
        const account = await guard.accounts.get(guard.user.username);
        if (!account || !verifyPassword(String(body?.current ?? ""), account.passwordHash)) {
            return NextResponse.json({ error: "Your current password is wrong." }, { status: 400 });
        }
        const next = String(body?.next ?? "");
        const weak = weakPasswordReason(next);
        if (weak) return NextResponse.json({ error: weak }, { status: 400 });
        await guard.accounts.save({ ...account, passwordHash: hashPassword(next), passwordSetAt: new Date().toISOString() });
        return NextResponse.json({ ok: true });
    }

    const guard = await kbGuard(req, { adminOnly: true });
    if (guard.error) return guard.error;

    // Creates every department account that does not exist yet and returns
    // the sign-in details once, for the master list. Existing accounts are
    // left alone (their passwords are not shown again).
    if (action === "create-all") {
        const now = new Date().toISOString();
        const rows = [];
        for (const u of kbUnits().filter((x) => !ADMIN_MANAGED_UNITS.includes(x.id))) {
            const username = defaultUsername(u.id);
            const existing = await guard.accounts.get(username);
            if (existing) {
                rows.push({ unitId: u.id, name: u.name, shortLabel: u.shortLabel, username, password: "", status: existing.disabled ? "existing (disabled)" : "existing: password unchanged" });
                continue;
            }
            const password = generatePassword();
            await guard.accounts.save({ username, unitIds: [u.id], passwordHash: hashPassword(password), disabled: false, failedCount: 0, createdAt: now, passwordSetAt: now });
            rows.push({ unitId: u.id, name: u.name, shortLabel: u.shortLabel, username, password, status: "new" });
        }
        return NextResponse.json({ ok: true, rows });
    }

    const unit = kbUnits().find((u) => u.id === String(body?.unitId ?? ""));
    if (!unit) return NextResponse.json({ error: "Unknown department" }, { status: 400 });
    const username = defaultUsername(unit.id);
    const existing = await guard.accounts.get(username);
    const now = new Date().toISOString();

    if (action === "create" || action === "reset") {
        if (action === "create" && existing) return NextResponse.json({ error: `${username} already exists. Use Reset password.` }, { status: 409 });
        const password = generatePassword();
        const account: KbAccount = {
            username,
            unitIds: existing?.unitIds ?? [unit.id],
            passwordHash: hashPassword(password),
            disabled: false,
            failedCount: 0,
            createdAt: existing?.createdAt ?? now,
            passwordSetAt: now,
            lastLoginAt: existing?.lastLoginAt,
        };
        await guard.accounts.save(account);
        // Shown once to the admin; not stored anywhere in plain text.
        return NextResponse.json({ ok: true, username, password });
    }
    if (action === "disable" || action === "enable") {
        if (!existing) return NextResponse.json({ error: "No account yet." }, { status: 404 });
        await guard.accounts.save({ ...existing, disabled: action === "disable" });
        return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
