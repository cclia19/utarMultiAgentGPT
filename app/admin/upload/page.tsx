"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertTriangle,
    BookOpen,
    CheckCircle2,
    ChevronRight,
    Clock,
    ExternalLink,
    FileText,
    Globe,
    History,
    KeyRound,
    Loader2,
    LogOut,
    Play,
    Plus,
    RefreshCw,
    RotateCcw,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import UploadWizard, { type WizardTarget } from "./UploadWizard";
import { ChangePassword } from "./Accounts";
import AdminNav from "../AdminNav";

/**
 * Knowledge-base uploader (/upload → here). Each department signs in with
 * its own account (lib/kb/accounts.ts) and sees only its own documents;
 * "admin" (the dashboard password) sees every department, the sync and the
 * department accounts. Uploading is a guided 3-step wizard (UploadWizard).
 */

type User = { username: string; admin: boolean; unitIds: string[] };
type Unit = { id: string; name: string; shortLabel: string; storeName: string; documents: number };
type Doc = { key: string; unitId: string; title: string; origin: "web" | "portal" | "manual"; sourceUrl?: string; liveVersion: number; updatedAt: string };
type Legacy = { name: string; displayName: string; createTime?: string; sizeBytes?: string };
type Version = { version: number; chars: number; title: string; author: string; note?: string; createdAt: string };
type RunItem = { key: string; title: string; unitId: string; outcome: string; detail?: string; version?: number };
type Run = { id: number; kind: string; startedAt: string; finishedAt?: string; items: RunItem[] };

const GUIDE_URL = "/admin/upload/guide";
const ORIGIN: Record<Doc["origin"], { label: string; icon: any; style: string; hint: string }> = {
    manual: { label: "Uploaded", icon: Upload, style: "bg-emerald-50 text-emerald-700 border-emerald-200", hint: "Uploaded by your department" },
    web: { label: "From website", icon: Globe, style: "bg-blue-50 text-blue-700 border-blue-200", hint: "Copied from a UTAR web page every month automatically" },
    portal: { label: "From portal", icon: Globe, style: "bg-violet-50 text-violet-700 border-violet-200", hint: "Copied from the UTAR portal automatically" },
};
const LEGACY_ORIGIN = {
    label: "Old uploader",
    icon: FileText,
    style: "bg-zinc-50 text-zinc-600 border-zinc-200",
    hint: "Uploaded with the previous uploader, before version history existed. Uploading a newer version adds it to the history from then on.",
};
const OUTCOME: Record<string, { label: string; style: string }> = {
    published: { label: "Published", style: "text-emerald-700" },
    unchanged: { label: "No change", style: "text-zinc-500" },
    held: { label: "Held for checking", style: "text-amber-700" },
    failed: { label: "Failed", style: "text-red-700" },
    retired: { label: "Removed", style: "text-zinc-500" },
    note: { label: "Note", style: "text-zinc-500" },
};

const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "–");
const fmtDateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "–");
const cleanName = (s: string) => s.replace(/\.(pdf|docx?|txt|md)$/i, "").replace(/[_-]+/g, " ").trim();

async function api<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { cache: "no-store", ...init });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data?.error || `HTTP ${res.status}`), { status: res.status, data });
    return data as T;
}

/** The name kept in the history for removals and rollbacks. */
function askName(): string | null {
    let name = "";
    try {
        name = localStorage.getItem("kb-admin-author") ?? "";
    } catch {
        // ignore
    }
    if (!name) {
        name = (prompt("Your name (kept in the document's history):") ?? "").trim();
        if (!name) return null;
        try {
            localStorage.setItem("kb-admin-author", name);
        } catch {
            // ignore
        }
    }
    return name;
}

// ---------------------------------------------------------------- sign-in

function Login({ onDone }: { onDone: () => void }) {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await api("/api/admin/kb/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
            onDone();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
            <div className="grid w-full max-w-4xl overflow-hidden rounded-xl bg-white shadow-xl md:grid-cols-2">
                <div className="flex flex-col justify-between bg-slate-900 p-8 text-white">
                    <div>
                        <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">UTARCHAT · Staff</div>
                        <h1 className="mt-1 text-2xl font-bold">Department document uploader</h1>
                        <p className="mt-3 text-sm text-slate-300">Upload and update the official documents UTARCHAT uses to answer students and staff about your department.</p>
                    </div>
                    <div className="mt-8 space-y-3 text-sm">
                        {["Upload the original Word or PDF document", "One topic per document", "State who it applies to and which campus"].map((t) => (
                            <div key={t} className="flex items-center gap-3 border-l-2 border-slate-500 pl-3 text-slate-200">
                                {t}
                            </div>
                        ))}
                        <a href={GUIDE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-white underline underline-offset-4">
                            <BookOpen className="h-4 w-4" /> Read the upload guide
                        </a>
                    </div>
                </div>
                <form onSubmit={submit} className="space-y-4 p-8">
                    <h2 className="text-xl font-bold text-zinc-900">Sign in</h2>
                    <label className="block text-sm font-medium text-zinc-700">
                        Username
                        <input
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5"
                            placeholder="e.g. dgskprchatbot"
                            autoComplete="username"
                            autoCapitalize="none"
                            autoFocus
                        />
                    </label>
                    <label className="block text-sm font-medium text-zinc-700">
                        Password
                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5" autoComplete="current-password" />
                    </label>
                    {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                    <button disabled={busy || !username || !password} className="w-full rounded-lg bg-slate-900 py-2.5 font-semibold text-white hover:bg-slate-800 disabled:bg-zinc-300">
                        {busy ? "Signing in…" : "Sign in"}
                    </button>
                    <p className="text-xs text-zinc-500">Your username is your department&apos;s short name plus “chatbot”. No account or forgot your password? Ask the UTARCHAT admin.</p>
                </form>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------- page

export default function KnowledgeBaseAdmin() {
    const [authed, setAuthed] = useState<boolean | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [tab, setTab] = useState<"documents" | "history">("documents");
    const [units, setUnits] = useState<Unit[]>([]);
    const [unitId, setUnitId] = useState("");
    const [docs, setDocs] = useState<Doc[]>([]);
    const [legacy, setLegacy] = useState<Legacy[]>([]);
    const [loading, setLoading] = useState(false);
    const [localMode, setLocalMode] = useState(false);
    const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
    const [wizard, setWizard] = useState<WizardTarget | null>(null);
    const [history, setHistory] = useState<{ doc: Doc; versions: Version[] } | null>(null);
    const [runs, setRuns] = useState<Run[]>([]);
    const [changingPassword, setChangingPassword] = useState(false);
    const [showWelcome, setShowWelcome] = useState(false);

    const handleError = useCallback((err: any) => {
        if (err?.status === 401) setAuthed(false);
        else setToast({ ok: false, text: err?.message || "Something went wrong" });
    }, []);

    const loadUnits = useCallback(async () => {
        try {
            const data = await api<{ units: Unit[]; localMode?: boolean; user: User }>("/api/admin/kb?view=units");
            setUnits(data.units);
            setUser(data.user);
            setLocalMode(Boolean(data.localMode));
            setAuthed(true);
            if (data.units.length === 1) setUnitId((cur) => cur || data.units[0].id);
            try {
                setShowWelcome(!data.user.admin && !localStorage.getItem("kb-welcome-dismissed"));
            } catch {
                // ignore
            }
        } catch (err: any) {
            if (err?.status === 401) setAuthed(false);
            else {
                setAuthed(true);
                handleError(err);
            }
        }
    }, [handleError]);

    const loadDocs = useCallback(
        async (id: string) => {
            if (!id) return;
            setLoading(true);
            try {
                const data = await api<{ documents: Doc[]; legacy: Legacy[] }>(`/api/admin/kb?view=documents&unit=${encodeURIComponent(id)}`);
                setDocs(data.documents);
                setLegacy(data.legacy);
            } catch (err) {
                handleError(err);
            } finally {
                setLoading(false);
            }
        },
        [handleError]
    );

    const loadRuns = useCallback(async () => {
        try {
            setRuns((await api<{ runs: Run[] }>("/api/admin/kb?view=runs")).runs);
        } catch (err) {
            handleError(err);
        }
    }, [handleError]);

    useEffect(() => {
        loadUnits();
    }, [loadUnits]);
    useEffect(() => {
        loadDocs(unitId);
        setHistory(null);
    }, [unitId, loadDocs]);
    useEffect(() => {
        if (tab === "history") loadRuns();
    }, [tab, loadRuns]);

    const unit = useMemo(() => units.find((u) => u.id === unitId), [units, unitId]);
    const live = docs.filter((d) => d.liveVersion > 0);
    const removed = docs.filter((d) => !d.liveVersion);
    // One list: every file UTARCHAT reads for this department, newest first.
    type Row = { kind: "doc"; doc: Doc; date: string } | { kind: "legacy"; legacy: Legacy; date: string };
    const rows: Row[] = [
        ...live.map((doc) => ({ kind: "doc" as const, doc, date: doc.updatedAt })),
        ...legacy.map((l) => ({ kind: "legacy" as const, legacy: l, date: l.createTime ?? "" })),
    ].sort((a, b) => b.date.localeCompare(a.date));
    const SIX_MONTHS = 182 * 864e5;
    const isOld = (iso: string) => Boolean(iso) && Date.now() - Date.parse(iso) > SIX_MONTHS;
    const oldCount = rows.filter((r) => isOld(r.date)).length;
    const lastUpdated = rows[0]?.date;

    const openHistory = async (doc: Doc) => {
        try {
            const data = await api<{ versions: Version[] }>(`/api/admin/kb?view=versions&key=${encodeURIComponent(doc.key)}`);
            setHistory({ doc, versions: data.versions });
        } catch (err) {
            handleError(err);
        }
    };

    const rollback = async (doc: Doc, version: number) => {
        const author = askName();
        if (!author) return;
        if (!confirm(`Make version ${version} of “${doc.title}” live again?\n\nStudents will get that version from now on. Nothing is deleted.`)) return;
        try {
            const { item } = await api<{ item: RunItem }>("/api/admin/kb/rollback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: doc.key, version, author }) });
            setToast({ ok: item.outcome !== "failed", text: item.outcome === "failed" ? `Could not restore: ${item.detail}` : `Version ${version} of “${doc.title}” is live again.` });
            await loadDocs(unitId);
            await openHistory(doc);
        } catch (err) {
            handleError(err);
        }
    };

    const remove = async (target: { doc?: Doc; legacy?: Legacy }) => {
        if (!unit) return;
        const author = askName();
        if (!author) return;
        const name = target.doc?.title ?? cleanName(target.legacy?.displayName ?? "this document");
        const question = target.doc
            ? `Remove “${name}” from UTARCHAT?\n\nStudents will no longer get answers from it. You can bring it back later from its History.`
            : `Remove “${name}”?\n\nIt was uploaded with the old uploader, which kept no copy, so it cannot be brought back. To swap it for the current file, press “Upload newer version” instead.`;
        if (!confirm(question)) return;
        try {
            const { item } = await api<{ item: RunItem }>("/api/admin/kb/remove", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ unit: unit.id, author, ...(target.doc ? { key: target.doc.key } : { legacyName: target.legacy!.name }) }),
            });
            setToast({ ok: item.outcome !== "failed", text: item.outcome === "failed" ? `Could not remove: ${item.detail}` : `“${name}” was removed from UTARCHAT.` });
            if (history?.doc.key === target.doc?.key) setHistory(null);
            await loadDocs(unit.id);
            await loadUnits();
        } catch (err) {
            handleError(err);
        }
    };

    const logout = async () => {
        await fetch("/api/admin/kb/login", { method: "DELETE" });
        setAuthed(false);
        setUser(null);
        setUnitId("");
    };

    if (authed === null)
        return (
            <div className="flex min-h-screen items-center justify-center text-zinc-400">
                <Loader2 className="h-6 w-6 animate-spin" />
            </div>
        );
    if (!authed) return <Login onDone={loadUnits} />;

    const tabs = [
        ["documents", user?.admin ? "Documents" : "My documents", FileText],
        ["history", "Activity", History],
    ] as const;

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-800">
            {user?.admin && <AdminNav />}
            {/* header */}
            <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
                            <FileText className="h-5 w-5" />
                        </div>
                        <div>
                            <div className="font-bold text-zinc-900">UTARCHAT document uploader</div>
                            <div className="text-xs text-zinc-500">
                                Signed in as <b className="text-zinc-700">{user?.username}</b>
                                {user?.admin ? " · admin, all departments" : unit ? ` · ${unit.name}` : ""}
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <a href={GUIDE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                            <BookOpen className="h-4 w-4" /> Upload guide <ExternalLink className="h-3 w-3" />
                        </a>
                        {user && !user.admin && (
                            <button onClick={() => setChangingPassword(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50">
                                <KeyRound className="h-4 w-4" /> Change password
                            </button>
                        )}
                        <button onClick={logout} className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50">
                            <LogOut className="h-4 w-4" /> Sign out
                        </button>
                    </div>
                </div>
                <nav className="mx-auto flex max-w-6xl gap-1 px-4">
                    {tabs.map(([t, label, Icon]) => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1 text-sm ${tab === t ? "border-slate-900 font-semibold text-slate-900" : "border-transparent text-zinc-500 hover:text-zinc-800"}`}
                        >
                            <Icon className="h-4 w-4" /> {label}
                        </button>
                    ))}
                </nav>
            </header>

            {changingPassword && <ChangePassword onClose={() => setChangingPassword(false)} />}
            {wizard && unit && (
                <UploadWizard
                    unit={unit}
                    target={wizard}
                    onClose={() => setWizard(null)}
                    onDone={async (r) => {
                        setWizard(null);
                        setToast(r);
                        await loadDocs(unit.id);
                        await loadUnits();
                    }}
                />
            )}

            <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
                {localMode && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
                        Local test mode: uploads are only recorded on this computer. The live chatbot is not changed.
                    </div>
                )}
                {toast && (
                    <div className={`flex items-start gap-3 rounded-lg border p-4 text-sm shadow-sm ${toast.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
                        {toast.ok ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />}
                        <span className="flex-1">{toast.text}</span>
                        <button onClick={() => setToast(null)} className="text-zinc-400 hover:text-zinc-700" aria-label="Dismiss">
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {tab === "documents" && (
                    <>
                        {showWelcome && (
                            <div className="flex flex-col gap-4 rounded-xl border border-slate-300 bg-white p-5 sm:flex-row sm:items-center">
                                <BookOpen className="h-8 w-8 shrink-0 text-slate-500" />
                                <div className="flex-1">
                                    <div className="font-semibold text-slate-900">Before your first upload</div>
                                    <p className="text-sm text-slate-600">
                                        Please read the upload guide. It explains what to upload, which files are accepted and how to prepare a document, with examples.
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <a href={GUIDE_URL} target="_blank" rel="noreferrer" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                        Open the guide
                                    </a>
                                    <button
                                        onClick={() => {
                                            setShowWelcome(false);
                                            try {
                                                localStorage.setItem("kb-welcome-dismissed", "1");
                                            } catch {
                                                // ignore
                                            }
                                        }}
                                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        )}

                        {user?.admin && (
                            <div className="flex flex-wrap items-center gap-2">
                                <select value={unitId} onChange={(e) => setUnitId(e.target.value)} className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm">
                                    <option value="">Choose a department…</option>
                                    {units.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.shortLabel} – {u.name} ({u.documents})
                                        </option>
                                    ))}
                                </select>
                                {unit && <span className="text-xs text-zinc-400">{unit.storeName}</span>}
                            </div>
                        )}

                        {!unit && user?.admin && (
                            <div className="rounded-xl border-2 border-dashed border-zinc-200 bg-white p-10 text-center text-zinc-500">Choose a department to see its documents.</div>
                        )}

                        {unit && (
                            <>
                                {/* department summary */}
                                <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
                                    <div className="flex-1">
                                        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{unit.shortLabel}</div>
                                        <h1 className="text-xl font-bold text-zinc-900">{unit.name}</h1>
                                        <div className="mt-3 flex flex-wrap gap-3">
                                            <Stat value={rows.length} label="documents in UTARCHAT" />
                                            <Stat value={fmtDate(lastUpdated)} label="latest upload" />
                                            <Stat value={oldCount} label="older than 6 months" warn={oldCount > 0} />
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setWizard({ kind: "new" })}
                                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-3.5 text-base font-semibold text-white hover:bg-slate-800"
                                    >
                                        <Plus className="h-5 w-5" /> Upload a document
                                    </button>
                                </div>

                                {/* documents */}
                                <section className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-base font-bold text-zinc-900">Documents UTARCHAT uses</h2>
                                        <button onClick={() => loadDocs(unit.id)} className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800">
                                            <RefreshCw className="h-4 w-4" /> Refresh
                                        </button>
                                    </div>
                                    {loading && (
                                        <div className="flex justify-center py-10 text-zinc-400">
                                            <Loader2 className="h-6 w-6 animate-spin" />
                                        </div>
                                    )}
                                    {!loading && rows.length > 0 && (
                                        <p className="text-sm text-zinc-500">
                                            Everything UTARCHAT uses to answer about {unit.shortLabel}, newest first. Check the dates: if a document is outdated, upload a newer version or remove it.
                                        </p>
                                    )}
                                    {!loading && rows.length === 0 && (
                                        <div className="rounded-xl border-2 border-dashed border-zinc-200 bg-white p-10 text-center">
                                            <FileText className="mx-auto h-10 w-10 text-slate-300" />
                                            <div className="mt-2 font-semibold text-zinc-900">No documents yet</div>
                                            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
                                                Start with the documents students ask your office about most: procedures, forms, fees, schedules and contacts.
                                            </p>
                                            <button onClick={() => setWizard({ kind: "new" })} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                                                <Plus className="h-4 w-4" /> Upload your first document
                                            </button>
                                        </div>
                                    )}
                                    {!loading &&
                                        rows.map((row) => {
                                            const d = row.kind === "doc" ? row.doc : null;
                                            const l = row.kind === "legacy" ? row.legacy : null;
                                            const o = d ? ORIGIN[d.origin] : LEGACY_ORIGIN;
                                            const title = d ? d.title : cleanName(l!.displayName || l!.name);
                                            return (
                                                <div key={d ? d.key : l!.name} className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                                                    <div className="flex min-w-0 flex-1 items-start gap-3">
                                                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${o.style}`}>
                                                            <o.icon className="h-5 w-5" />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-semibold text-zinc-900">{title}</div>
                                                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500">
                                                                <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
                                                                    <Clock className="h-3 w-3" /> {fmtDate(row.date)}
                                                                </span>
                                                                <span title={o.hint} className={`rounded-full border px-2 py-0.5 ${o.style}`}>
                                                                    {o.label}
                                                                </span>
                                                                {d && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">● Live · version {d.liveVersion}</span>}
                                                                {isOld(row.date) && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">Over 6 months old: still current?</span>}
                                                                {d?.sourceUrl && (
                                                                    <a href={d.sourceUrl} target="_blank" rel="noreferrer" className="truncate text-blue-600 underline">
                                                                        source page
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        {(l || d?.origin === "manual") && (
                                                            <button
                                                                onClick={() => setWizard(d ? { kind: "version", key: d.key, title: d.title } : { kind: "replace", legacyName: l!.name, title })}
                                                                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                                            >
                                                                <Upload className="h-3.5 w-3.5" /> Upload newer version
                                                            </button>
                                                        )}
                                                        {d && (
                                                            <button onClick={() => openHistory(d)} className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50">
                                                                <History className="h-3.5 w-3.5" /> History
                                                            </button>
                                                        )}
                                                        {(l || d?.origin === "manual") && (
                                                            <button
                                                                onClick={() => remove(d ? { doc: d } : { legacy: l! })}
                                                                className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" /> Remove
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    {!loading && removed.length > 0 && (
                                        <details className="rounded-lg border border-zinc-200 bg-white p-4 text-sm">
                                            <summary className="cursor-pointer text-zinc-600">
                                                {removed.length} removed document{removed.length > 1 ? "s" : ""} (can be brought back)
                                            </summary>
                                            <ul className="mt-2 divide-y divide-zinc-100">
                                                {removed.map((d) => (
                                                    <li key={d.key} className="flex items-center justify-between py-2">
                                                        <span className="text-zinc-600">{d.title}</span>
                                                        <button onClick={() => openHistory(d)} className="inline-flex items-center gap-1 text-xs text-blue-700 underline">
                                                            History <ChevronRight className="h-3 w-3" />
                                                        </button>
                                                    </li>
                                                ))}
                                            </ul>
                                        </details>
                                    )}
                                </section>
                            </>
                        )}
                    </>
                )}

                {tab === "history" && <Activity runs={runs} admin={Boolean(user?.admin)} onRefresh={loadRuns} />}
            </main>

            {/* version history drawer */}
            {history && (
                <div className="fixed inset-0 z-40 flex justify-end bg-zinc-900/30" onClick={() => setHistory(null)}>
                    <aside onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Version history</div>
                                <h2 className="text-lg font-bold text-zinc-900">{history.doc.title}</h2>
                            </div>
                            <button onClick={() => setHistory(null)} className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100" aria-label="Close">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <p className="mt-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-900">Every upload is kept. If a newer version has a mistake, press “Make live again” on an earlier one.</p>
                        <ol className="relative mt-5 space-y-4 border-l-2 border-zinc-200 pl-5">
                            {history.versions.map((v) => {
                                const isLive = v.version === history.doc.liveVersion;
                                return (
                                    <li key={v.version} className="relative">
                                        <span className={`absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white ${isLive ? "bg-emerald-500" : "bg-zinc-300"}`} />
                                        <div className={`rounded-lg border p-3 ${isLive ? "border-emerald-300 bg-emerald-50" : "border-zinc-200"}`}>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-semibold text-zinc-900">Version {v.version}</span>
                                                {isLive && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-semibold text-white">Live now</span>}
                                            </div>
                                            <div className="mt-1 text-xs text-zinc-500">
                                                {fmtDateTime(v.createdAt)} · {v.author.replace(/^[^:]+:/, "")}
                                            </div>
                                            {v.note && <div className="mt-1 text-sm text-zinc-700">“{v.note}”</div>}
                                            {!isLive && (
                                                <button onClick={() => rollback(history.doc, v.version)} className="mt-2 inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-1 text-xs hover:bg-zinc-50">
                                                    <RotateCcw className="h-3 w-3" /> Make live again
                                                </button>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </aside>
                </div>
            )}
        </div>
    );
}

function Stat({ value, label, warn }: { value: number | string; label: string; warn?: boolean }) {
    return (
        <div className={`rounded-lg border px-4 py-2 ${warn ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-slate-50"}`}>
            <div>
                <div className={`text-lg font-bold leading-none ${warn ? "text-amber-800" : "text-zinc-900"}`}>{value}</div>
                <div className="text-xs text-zinc-500">{label}</div>
            </div>
        </div>
    );
}

/** Uploads, removals and (for the admin) the monthly sync. */
function Activity({ runs, admin, onRefresh }: { runs: Run[]; admin: boolean; onRefresh: () => void }) {
    type CloudRun = { status: string; conclusion: string | null; startedAt: string; trigger: string; url: string };
    const [cloudRun, setCloudRun] = useState<CloudRun | null>(null);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const loadCloud = useCallback(async () => {
        if (!admin) return;
        try {
            setCloudRun((await api<{ run: CloudRun | null }>("/api/admin/kb/sync")).run);
        } catch (err: any) {
            setNote(err?.message || "Could not read the sync status");
        }
    }, [admin]);
    useEffect(() => {
        loadCloud();
    }, [loadCloud]);
    const syncNow = async () => {
        if (!confirm("Run the full sync now? It refreshes programme pages, official pages and staff profiles, and takes about 10–15 minutes.")) return;
        setBusy(true);
        try {
            await api("/api/admin/kb/sync", { method: "POST" });
            setNote("Sync started. It takes about 10–15 minutes; press Refresh to see the result.");
            setTimeout(loadCloud, 5000);
        } catch (err: any) {
            setNote(err?.message || "Could not start the sync");
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <button
                    onClick={() => {
                        onRefresh();
                        loadCloud();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-sm"
                >
                    <RefreshCw className="h-4 w-4" /> Refresh
                </button>
                {admin && (
                    <button
                        onClick={syncNow}
                        disabled={busy || cloudRun?.status === "in_progress" || cloudRun?.status === "queued"}
                        className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
                    >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Sync web pages now
                    </button>
                )}
                {admin && cloudRun && (
                    <span className="text-sm text-zinc-600">
                        Last sync {fmtDateTime(cloudRun.startedAt)} ({cloudRun.trigger === "schedule" ? "monthly" : "manual"}) ·{" "}
                        {cloudRun.status === "completed" ? (cloudRun.conclusion === "success" ? "✅ done" : `⚠️ ${cloudRun.conclusion}`) : "⏳ running"} ·{" "}
                        <a href={cloudRun.url} target="_blank" rel="noreferrer" className="underline">
                            details
                        </a>
                    </span>
                )}
            </div>
            {note && <p className="text-sm text-zinc-600">{note}</p>}
            {runs.length === 0 && <div className="rounded-xl border-2 border-dashed border-zinc-200 bg-white p-10 text-center text-zinc-500">No activity yet.</div>}
            {runs.map((r) => {
                const attention = r.items.filter((i) => i.outcome === "held" || i.outcome === "failed");
                const kind = r.kind === "upload" ? "Upload" : r.kind === "remove" ? "Removal" : r.kind === "rollback" ? "Restore" : r.kind === "sync" ? "Web sync" : r.kind;
                return (
                    <details key={r.id} className="rounded-lg border border-zinc-200 bg-white p-4 text-sm shadow-sm">
                        <summary className="cursor-pointer">
                            <span className="font-semibold">{kind}</span> · {fmtDateTime(r.startedAt)} · {r.items.length} item{r.items.length > 1 ? "s" : ""}
                            {attention.length > 0 && <span className="text-amber-700"> · {attention.length} need attention</span>}
                        </summary>
                        <ul className="mt-2 space-y-1 text-xs">
                            {[...attention, ...r.items.filter((i) => !attention.includes(i))].map((i, n) => (
                                <li key={n} className={OUTCOME[i.outcome]?.style ?? ""}>
                                    <b>{OUTCOME[i.outcome]?.label ?? i.outcome}</b> · {i.title}
                                    {i.version ? ` · version ${i.version}` : ""}
                                    {i.detail ? ` – ${i.detail}` : ""}
                                </li>
                            ))}
                        </ul>
                    </details>
                );
            })}
        </div>
    );
}
