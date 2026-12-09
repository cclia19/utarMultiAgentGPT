"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, KeyRound, Loader2, UserPlus } from "lucide-react";

type Dept = { unitId: string; name: string; shortLabel: string; username: string; exists: boolean; disabled: boolean; createdAt?: string; passwordSetAt?: string; lastLoginAt?: string };

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "–");

async function post(body: object) {
    const res = await fetch("/api/admin/kb/accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
    return data;
}

/** Admin: one account per department; create, reset password, disable. */
export function AccountsPanel() {
    const [depts, setDepts] = useState<Dept[]>([]);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [issued, setIssued] = useState<{ username: string; password: string; name: string } | null>(null);
    const [filter, setFilter] = useState("");

    const load = useCallback(async () => {
        const res = await fetch("/api/admin/kb/accounts", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (res.ok) setDepts(data.departments);
        else setError(data?.error || "Could not load accounts");
    }, []);
    useEffect(() => {
        load();
    }, [load]);

    const act = async (d: Dept, action: "create" | "reset" | "disable" | "enable") => {
        if (action === "reset" && !confirm(`Reset the password for ${d.username}? The old password stops working at once.`)) return;
        if (action === "disable" && !confirm(`Disable ${d.username}? The department can no longer sign in.`)) return;
        setBusy(d.unitId);
        setError("");
        try {
            const data = await post({ action, unitId: d.unitId });
            if (data.password) setIssued({ username: data.username, password: data.password, name: d.name });
            await load();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setBusy("");
        }
    };

    const createAll = async (reset = false) => {
        const missing = depts.filter((d) => !d.exists && !["general", "staff-expertise"].includes(d.unitId)).length;
        if (!reset && !missing) return alert("Every department already has an account, and passwords cannot be shown again.\n\nIf you need a full list with passwords, use “Reset all passwords & download master list”.");
        if (reset) {
            if (!confirm("Give EVERY department a new password and download the full master list?\n\nThe old passwords stop working immediately. Each department needs the new password the next time it signs in.")) return;
            if (prompt("Type RESET to confirm.") !== "RESET") return;
        } else if (!confirm(`Create accounts for the ${missing} departments without one, and download the master list?\n\nThe file contains the passwords. Keep it private and send it only to the person who distributes them.`)) return;
        setBusy(reset ? "reset-all" : "all");
        setError("");
        try {
            const { rows } = await post({ action: reset ? "reset-all" : "create-all" });
            const origin = location.origin;
            const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
            const header = ["Department", "Short name", "Username", "Password", "Status", "Uploader", "Upload guide"];
            const lines = rows.map((r: any) => [r.name, r.shortLabel, r.username, r.password, r.status, `${origin}/upload`, `${origin}/admin/upload/guide`].map(esc).join(","));
            const csv = "\uFEFF" + [header.map(esc).join(","), ...lines].join("\r\n");
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
            a.download = `UTARCHAT-uploader-logins-${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(a.href);
            await load();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setBusy("");
        }
    };

    const shown = depts.filter((d) => !filter || `${d.name} ${d.shortLabel} ${d.username}`.toLowerCase().includes(filter.toLowerCase()));
    const active = depts.filter((d) => d.exists && !d.disabled).length;

    return (
        <div className="space-y-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
                Each department signs in with its own account and can only see and change its own documents. Create an account, then send the username and password to the
                department privately (not in a group chat). Each department shares one account; only you can set or reset passwords. {active} of {depts.length} departments have an active account.
            </div>
            {issued && (
                <div className="rounded-xl border-2 border-slate-300 bg-slate-50 p-4">
                    <div className="mb-2 text-sm font-semibold text-slate-900">Password for {issued.name}: shown only once</div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-sm">
                        <span>
                            Username: <b>{issued.username}</b>
                        </span>
                        <span>
                            Password: <b>{issued.password}</b>
                        </span>
                        <button
                            onClick={() => navigator.clipboard.writeText(`UTARCHAT uploader: ${location.origin}/admin/upload\nUsername: ${issued.username}\nPassword: ${issued.password}`)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 font-sans text-xs"
                        >
                            <Copy className="h-3 w-3" /> Copy sign-in details
                        </button>
                        <button onClick={() => setIssued(null)} className="font-sans text-xs text-slate-700 underline">
                            Done
                        </button>
                    </div>
                </div>
            )}
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex flex-wrap items-center gap-2">
                <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find a department…" className="w-64 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm" />
                <button onClick={() => createAll()} disabled={!!busy} className="inline-flex items-center gap-1 rounded-lg bg-utar-navy px-3 py-1.5 text-sm text-white disabled:opacity-50">
                    {busy === "all" ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Create all accounts &amp; download master list
                </button>
                <button onClick={() => createAll(true)} disabled={!!busy} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50">
                    {busy === "reset-all" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Reset all passwords &amp; download master list
                </button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
                <table className="min-w-full text-sm">
                    <thead className="bg-zinc-50 text-left text-xs text-zinc-500">
                        <tr>
                            <th className="px-3 py-2">Department</th>
                            <th className="px-3 py-2">Username</th>
                            <th className="px-3 py-2">Status</th>
                            <th className="px-3 py-2">Last sign-in</th>
                            <th className="px-3 py-2" />
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((d) => (
                            <tr key={d.unitId} className="border-t border-zinc-100">
                                <td className="px-3 py-2">
                                    <div className="font-medium text-zinc-900">{d.shortLabel}</div>
                                    <div className="text-xs text-zinc-500">{d.name}</div>
                                </td>
                                <td className="px-3 py-2 font-mono text-xs">{d.username}</td>
                                <td className="px-3 py-2 text-xs">
                                    {!d.exists ? <span className="text-zinc-400">No account</span> : d.disabled ? <span className="text-red-700">Disabled</span> : <span className="text-emerald-700">Active</span>}
                                </td>
                                <td className="px-3 py-2 text-xs text-zinc-500">{fmt(d.lastLoginAt)}</td>
                                <td className="space-x-1 whitespace-nowrap px-3 py-2 text-right">
                                    {busy === d.unitId && <Loader2 className="inline h-4 w-4 animate-spin text-zinc-400" />}
                                    {!d.exists ? (
                                        <button onClick={() => act(d, "create")} className="inline-flex items-center gap-1 rounded bg-utar-navy px-2 py-0.5 text-xs text-white">
                                            <UserPlus className="h-3 w-3" /> Create account
                                        </button>
                                    ) : (
                                        <>
                                            <button onClick={() => act(d, "reset")} className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-0.5 text-xs">
                                                <KeyRound className="h-3 w-3" /> Reset password
                                            </button>
                                            <button onClick={() => act(d, d.disabled ? "enable" : "disable")} className="rounded border border-zinc-300 px-2 py-0.5 text-xs">
                                                {d.disabled ? "Enable" : "Disable"}
                                            </button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

/** A department changes its own password. */
