"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import AdminNav from "../AdminNav";
import { AccountsPanel } from "../upload/Accounts";

/** Admin only: create, reset and disable department uploader accounts. */
export default function AccountsPage() {
    const [state, setState] = useState<"loading" | "ok" | "signin" | "forbidden">("loading");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const check = useCallback(async () => {
        const res = await fetch("/api/admin/kb/accounts", { cache: "no-store" });
        setState(res.ok ? "ok" : res.status === 403 ? "forbidden" : "signin");
    }, []);
    useEffect(() => {
        check();
    }, [check]);

    const signIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        const res = await fetch("/api/admin/kb/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "admin", password }) });
        if (res.ok) check();
        else setError((await res.json().catch(() => ({}))).error || "Sign-in failed.");
    };

    if (state === "loading") return <div className="flex min-h-screen items-center justify-center text-zinc-400"><Loader2 className="h-6 w-6 animate-spin" /></div>;
    if (state !== "ok")
        return (
            <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
                <form onSubmit={signIn} className="w-full max-w-sm space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-2 font-semibold text-zinc-900"><Lock className="h-4 w-4" /> UTARCHAT admin</div>
                    {state === "forbidden" && <p className="text-sm text-amber-700">You are signed in as a department. Department accounts are managed by the UTARCHAT admin.</p>}
                    <input type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
                    {error && <p className="text-xs text-red-600">{error}</p>}
                    <button disabled={!password} className="w-full rounded-lg bg-utar-navy py-2 text-sm text-white disabled:opacity-50">Sign in</button>
                </form>
            </main>
        );
    return (
        <div className="min-h-screen bg-zinc-50">
            <AdminNav />
            <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
                <h1 className="text-xl font-bold text-zinc-900">Department accounts</h1>
                <AccountsPanel />
            </main>
        </div>
    );
}
