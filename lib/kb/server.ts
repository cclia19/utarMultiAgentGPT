import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isDashboardAuthed } from "@/lib/analytics/auth";
import { getSql } from "@/lib/analytics/db";
import { ai } from "@/lib/gemini";
import { ORG_UNITS } from "@/lib/orgUnits";
import path from "node:path";
import { GeminiPublisher, RecordingPublisher } from "./publisher.ts";
import { FileVersionStore, PostgresVersionStore } from "./versionStore.ts";
import { FileAccountStore, KB_COOKIE, PostgresAccountStore, readSession, type KbUser } from "./accounts.ts";

/**
 * Shared setup for the /admin/upload API routes: the dashboard login, the
 * Postgres version store and the Gemini publisher. Must not import anything
 * that loads the `undici` package (see lib/kb/fetchHtml.ts).
 */
function accountStore() {
    const sql = getSql();
    if (sql) return new PostgresAccountStore(sql);
    if (process.env.NODE_ENV !== "production") return new FileAccountStore(path.resolve(process.cwd(), "../kb-admin-local-accounts.json"));
    return null;
}

/** The signed-in user: the admin (dashboard password) or a department account. */
export async function currentUser(req: NextRequest): Promise<KbUser | null> {
    if (isDashboardAuthed(req)) return { username: "admin", admin: true, unitIds: [] };
    const username = readSession(req.cookies.get(KB_COOKIE)?.value);
    if (!username) return null;
    const account = await accountStore()?.get(username);
    if (!account || account.disabled) return null;
    return { username, admin: false, unitIds: account.unitIds };
}

/** May this user change the unit's documents? */
export function canEditUnit(user: KbUser, unitId: string): boolean {
    return user.admin || user.unitIds.includes(unitId);
}

/**
 * Shared setup for the /admin/upload API routes: the signed-in user, the
 * Postgres version store and the Gemini publisher. Must not import anything
 * that loads the `undici` package (see lib/kb/fetchHtml.ts).
 * `adminOnly` refuses department accounts.
 */
export async function kbGuard(req: NextRequest, opts: { adminOnly?: boolean } = {}) {
    const user = await currentUser(req);
    if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    if (opts.adminOnly && !user.admin) return { error: NextResponse.json({ error: "Only the UTARCHAT admin can do this." }, { status: 403 }) };
    const forbidden = (unitId: string) =>
        canEditUnit(user, unitId) ? null : NextResponse.json({ error: "Your account can only see and change your own department's documents." }, { status: 403 });
    const accounts = accountStore();
    const sql = getSql();
    if (!sql) {
        // `next dev` without a database: local test mode. Versions go to a JSON
        // file and uploads are only recorded, so the live stores are untouched.
        if (process.env.NODE_ENV !== "production") {
            return { user, forbidden, accounts: accounts!, localMode: true, deps: { store: new FileVersionStore(path.resolve(process.cwd(), "../kb-admin-local-state.json")), publisher: new RecordingPublisher() } };
        }
        return { error: NextResponse.json({ error: "DATABASE_URL is not set: versions cannot be stored." }, { status: 503 }) };
    }
    return { user, forbidden, accounts: accounts!, localMode: false, deps: { store: new PostgresVersionStore(sql), publisher: new GeminiPublisher(ai) } };
}

export { accountStore };

/** Departments that answer questions and have a knowledge store. */
export function kbUnits() {
    return ORG_UNITS.filter((u: any) => u.enabledForChat && u.storeResourceIds?.length).map((u: any) => ({
        id: u.id as string,
        name: u.name as string,
        shortLabel: (u.shortLabel ?? u.id) as string,
        storeName: u.storeResourceIds[0] as string,
    }));
}

/** Documents in a store that this system did not create (old intranet uploader). */
export async function legacyDocuments(storeName: string) {
    const out: { name: string; displayName: string; createTime?: string; sizeBytes?: string }[] = [];
    const pager = await ai.fileSearchStores.documents.list({ parent: storeName, config: { pageSize: 20 } });
    for await (const d of pager as any) {
        const managed = (d.customMetadata ?? []).some((m: any) => m.key === "kb_key");
        if (!managed) out.push({ name: d.name, displayName: d.displayName, createTime: d.createTime, sizeBytes: d.sizeBytes });
        if (out.length >= 200) break;
    }
    return out;
}

/**
 * An old-uploader document in this store (no kb_key metadata). Checked before
 * removing one, so the page can never remove a versioned document this way
 * or a document from another department's store.
 */
export async function isLegacyDocument(name: string, storeName: string): Promise<{ ok: boolean; displayName?: string }> {
    if (!name.startsWith(`${storeName}/documents/`)) return { ok: false };
    try {
        const doc: any = await ai.fileSearchStores.documents.get({ name });
        const managed = (doc?.customMetadata ?? []).some((m: any) => m.key === "kb_key");
        return { ok: !managed, displayName: doc?.displayName };
    } catch {
        return { ok: false };
    }
}

export const slug = (s: string) =>
    s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80);
