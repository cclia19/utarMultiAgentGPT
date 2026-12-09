/**
 * Department logins for the knowledge-base uploader (/admin/upload).
 *
 * - Each department gets its own account (e.g. "dgskprchatbot" for DGS
 *   Kampar) that can only see and change that department's documents.
 * - The admin (the analytics dashboard password) can do everything, and
 *   creates accounts / resets passwords. A new password is generated on the
 *   server and shown once to the admin, who passes it to the department.
 * - Passwords are stored as scrypt hashes; 5 wrong passwords lock the account
 *   for 15 minutes.
 * - Sessions are a signed cookie: { username, expiry } + HMAC.
 */
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import type { Sql } from "postgres";

export const KB_COOKIE = "utarchat_kb";
export const KB_SESSION_DAYS = 7;
export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;

export type KbAccount = {
    username: string;
    /** Units this account may change (lib/orgUnits.ts ids). */
    unitIds: string[];
    passwordHash: string;
    disabled: boolean;
    failedCount: number;
    lockedUntil?: string;
    createdAt: string;
    passwordSetAt: string;
    lastLoginAt?: string;
};

/** Who is signed in: the admin, or a department account. */
export type KbUser = { username: string; admin: boolean; unitIds: string[] };

// ---------- pure helpers ----------

const CAMPUS_SUFFIX: Record<string, string> = { kampar: "kpr", "sungai-long": "sl" };

/** Where the unit id differs from the short name people use. */
const USERNAME_OVERRIDES: Record<string, string> = { "vp-student-alumni": "ovpsdarchatbot", fass: "faschatbot" };

/**
 * Units no single department runs: General is UTAR-wide, Staff Expertise is
 * refreshed monthly from the staff directory. Only the admin uploads there,
 * so "create all" skips them.
 */
export const ADMIN_MANAGED_UNITS = ["general", "staff-expertise"];

/** "dgs-kampar" → "dgskprchatbot", "fict" → "fictchatbot". Pure. */
export function defaultUsername(unitId: string): string {
    if (USERNAME_OVERRIDES[unitId]) return USERNAME_OVERRIDES[unitId];
    let id = unitId.toLowerCase();
    for (const [campus, short] of Object.entries(CAMPUS_SUFFIX)) {
        if (id.endsWith(`-${campus}`)) id = `${id.slice(0, -campus.length - 1)}${short}`;
    }
    return `${id.replace(/[^a-z0-9]/g, "")}chatbot`;
}

/** A random password that is easy to read out and type: 3 groups of 4. */
export function generatePassword(): string {
    const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/l/I
    const bytes = randomBytes(12);
    const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]);
    return [chars.slice(0, 4), chars.slice(4, 8), chars.slice(8, 12)].map((g) => g.join("")).join("-");
}

export function hashPassword(password: string): string {
    const salt = randomBytes(16);
    const hash = scryptSync(password, salt, 32);
    return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
    const [scheme, saltB64, hashB64] = String(stored || "").split("$");
    if (scheme !== "scrypt" || !saltB64 || !hashB64) return false;
    const expected = Buffer.from(hashB64, "base64");
    const got = scryptSync(String(password || ""), Buffer.from(saltB64, "base64"), expected.length);
    return timingSafeEqual(got, expected);
}

/** A password a department sets for itself must be at least this good. Pure. */
export function weakPasswordReason(password: string): string | null {
    if (password.length < 10) return "Use at least 10 characters.";
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return "Use both letters and numbers.";
    return null;
}

function sessionSecret(): string | null {
    return process.env.KB_SESSION_SECRET || process.env.DASHBOARD_PASSWORD || null;
}

/** Signed session value for a department account. */
export function signSession(username: string, now = Date.now()): string | null {
    const secret = sessionSecret();
    if (!secret) return null;
    const payload = Buffer.from(JSON.stringify({ u: username, exp: now + KB_SESSION_DAYS * 864e5 })).toString("base64url");
    const sig = createHmac("sha256", secret).update(`kb-session-v1.${payload}`).digest("base64url");
    return `${payload}.${sig}`;
}

/** The username in a valid, unexpired session value, else null. */
export function readSession(value: string | undefined, now = Date.now()): string | null {
    const secret = sessionSecret();
    if (!secret || !value) return null;
    const [payload, sig] = value.split(".");
    if (!payload || !sig) return null;
    const expected = createHmac("sha256", secret).update(`kb-session-v1.${payload}`).digest("base64url");
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    try {
        const { u, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
        return typeof u === "string" && typeof exp === "number" && exp > now ? u : null;
    } catch {
        return null;
    }
}

/** Is the account locked out after too many wrong passwords? Pure. */
export function isLocked(account: Pick<KbAccount, "lockedUntil">, now = Date.now()): boolean {
    return Boolean(account.lockedUntil && Date.parse(account.lockedUntil) > now);
}

// ---------- storage ----------

export interface KbAccountStore {
    get(username: string): Promise<KbAccount | null>;
    list(): Promise<KbAccount[]>;
    save(account: KbAccount): Promise<void>;
}

const SCHEMA = `CREATE TABLE IF NOT EXISTS kb_accounts (
    username TEXT PRIMARY KEY,
    unit_ids TEXT[] NOT NULL,
    password_hash TEXT NOT NULL,
    disabled BOOLEAN NOT NULL DEFAULT FALSE,
    failed_count INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    password_set_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at TIMESTAMPTZ
)`;

const iso = (v: any) => (v ? new Date(v).toISOString() : undefined);

export class PostgresAccountStore implements KbAccountStore {
    private ready: Promise<unknown> | null = null;
    private sql: Sql;
    constructor(sql: Sql) {
        this.sql = sql;
    }
    private schema() {
        return (this.ready ??= this.sql.unsafe(SCHEMA));
    }
    private row(r: any): KbAccount {
        return {
            username: r.username,
            unitIds: r.unit_ids,
            passwordHash: r.password_hash,
            disabled: r.disabled,
            failedCount: r.failed_count,
            lockedUntil: iso(r.locked_until),
            createdAt: iso(r.created_at)!,
            passwordSetAt: iso(r.password_set_at)!,
            lastLoginAt: iso(r.last_login_at),
        };
    }
    async get(username: string) {
        await this.schema();
        const rows = await this.sql`SELECT * FROM kb_accounts WHERE username = ${username}`;
        return rows[0] ? this.row(rows[0]) : null;
    }
    async list() {
        await this.schema();
        return (await this.sql`SELECT * FROM kb_accounts ORDER BY username`).map((r) => this.row(r));
    }
    async save(a: KbAccount) {
        await this.schema();
        await this.sql`
            INSERT INTO kb_accounts (username, unit_ids, password_hash, disabled, failed_count, locked_until, created_at, password_set_at, last_login_at)
            VALUES (${a.username}, ${a.unitIds}, ${a.passwordHash}, ${a.disabled}, ${a.failedCount}, ${a.lockedUntil ?? null}, ${a.createdAt}, ${a.passwordSetAt}, ${a.lastLoginAt ?? null})
            ON CONFLICT (username) DO UPDATE SET
                unit_ids = EXCLUDED.unit_ids, password_hash = EXCLUDED.password_hash, disabled = EXCLUDED.disabled,
                failed_count = EXCLUDED.failed_count, locked_until = EXCLUDED.locked_until,
                password_set_at = EXCLUDED.password_set_at, last_login_at = EXCLUDED.last_login_at`;
    }
}

/** Local test mode (no database): accounts in a JSON file. */
export class FileAccountStore implements KbAccountStore {
    private file: string;
    constructor(file: string) {
        this.file = file;
    }
    private read(): Record<string, KbAccount> {
        try {
            return JSON.parse(fs.readFileSync(this.file, "utf8"));
        } catch {
            return {};
        }
    }
    async get(username: string) {
        return this.read()[username] ?? null;
    }
    async list() {
        return Object.values(this.read()).sort((a, b) => a.username.localeCompare(b.username));
    }
    async save(a: KbAccount) {
        const all = this.read();
        all[a.username] = a;
        fs.writeFileSync(this.file, JSON.stringify(all, null, 2));
    }
}

// ---------- sign-in ----------

export type SignInResult = { ok: true; account: KbAccount } | { ok: false; error: string };

/** Checks a department password, counting failures and locking after MAX_FAILED. */
export async function signIn(store: KbAccountStore, username: string, password: string, now = Date.now()): Promise<SignInResult> {
    const generic = "Wrong username or password.";
    const account = await store.get(username.trim().toLowerCase());
    if (!account || account.disabled) return { ok: false, error: generic };
    if (isLocked(account, now)) return { ok: false, error: `Too many wrong passwords. Try again after ${new Date(account.lockedUntil!).toLocaleTimeString("en-GB", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit" })}.` };
    if (!verifyPassword(password, account.passwordHash)) {
        const failedCount = account.failedCount + 1;
        const locked = failedCount >= MAX_FAILED;
        await store.save({ ...account, failedCount: locked ? 0 : failedCount, lockedUntil: locked ? new Date(now + LOCK_MINUTES * 60e3).toISOString() : account.lockedUntil });
        return { ok: false, error: locked ? `Too many wrong passwords. The account is locked for ${LOCK_MINUTES} minutes.` : generic };
    }
    const updated = { ...account, failedCount: 0, lockedUntil: undefined, lastLoginAt: new Date(now).toISOString() };
    await store.save(updated);
    return { ok: true, account: updated };
}
