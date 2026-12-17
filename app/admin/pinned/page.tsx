"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Lock, Plus, Search, Trash2 } from "lucide-react";
import AdminNav from "../AdminNav";

type Status = "off" | "test" | "live";
type Lang = "en" | "ms" | "zh";
type Pinned = { id: string; title: string; examples: string[]; answers: Record<Lang, string>; agentId: string; status: Status; updatedAt: string };
type Draft = Omit<Pinned, "examples" | "updatedAt"> & { examples: string; updatedAt?: string; isNew?: boolean };

const LANGS: { id: Lang; label: string }[] = [
    { id: "en", label: "English" },
    { id: "ms", label: "Bahasa Melayu" },
    { id: "zh", label: "中文" },
];

const STATUS: { id: Status; label: string; hint: string; on: string }[] = [
    { id: "off", label: "Off", hint: "Not used anywhere.", on: "bg-zinc-700 text-white" },
    { id: "test", label: "Testing only", hint: "Used on the preview site and local tests. Students on the live site do not see it.", on: "bg-amber-500 text-white" },
    { id: "live", label: "Live", hint: "Used on the live site for every student who asks a matching question.", on: "bg-utar-red text-white" },
];

const toDraft = (p: Pinned): Draft => ({ ...p, examples: p.examples.join("\n") });
const blank = (): Draft => ({ id: "", title: "", examples: "", answers: { en: "", ms: "", zh: "" }, agentId: "general", status: "off", isNew: true });

/** Admin only: fixed answers for chosen questions, e.g. the launch-event demo. */
export default function PinnedPage() {
    const [state, setState] = useState<"loading" | "ok" | "signin" | "forbidden">("loading");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [items, setItems] = useState<Draft[]>([]);
    const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
    const [liveSite, setLiveSite] = useState(false);

    const load = useCallback(async () => {
        const res = await fetch("/api/admin/pinned", { cache: "no-store" });
        if (!res.ok) return setState(res.status === 403 ? "forbidden" : "signin");
        const data = await res.json();
        setItems(data.pinned.map(toDraft));
        setDepartments(data.departments);
        setLiveSite(data.liveSite);
        setState("ok");
    }, []);
    useEffect(() => {
        load();
    }, [load]);

    const signIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        const res = await fetch("/api/admin/kb/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "admin", password }) });
        if (res.ok) load();
        else setError((await res.json().catch(() => ({}))).error || "Sign-in failed.");
    };

    if (state === "loading") return <div className="flex min-h-screen items-center justify-center text-zinc-400"><Loader2 className="h-6 w-6 animate-spin" /></div>;
    if (state !== "ok")
        return (
            <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
                <form onSubmit={signIn} className="w-full max-w-sm space-y-3 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-2 font-semibold text-zinc-900"><Lock className="h-4 w-4" /> UTARCHAT admin</div>
                    {state === "forbidden" && <p className="text-sm text-amber-700">You are signed in as a department. Pinned answers are managed by the UTARCHAT admin.</p>}
                    <input type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
                    {error && <p className="text-xs text-red-600">{error}</p>}
                    <button disabled={!password} className="w-full rounded-lg bg-utar-navy py-2 text-sm text-white disabled:opacity-50">Sign in</button>
                </form>
            </main>
        );

    return (
        <div className="min-h-screen bg-zinc-50">
            <AdminNav />
            <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-utar-navy">Pinned answers</h1>
                        <p className="mt-1 max-w-2xl text-sm text-zinc-600">
                            When a student asks one of the example questions, or something very close to it, UTARCHAT gives the approved answer below instead of searching.
                            Use this for the launch demo and for answers that must always be exactly right.
                        </p>
                    </div>
                    <button onClick={() => setItems((x) => [blank(), ...x])} className="inline-flex items-center gap-1.5 rounded-lg bg-utar-navy px-4 py-2 text-sm font-semibold text-white hover:bg-utar-blue">
                        <Plus className="h-4 w-4" /> New pinned answer
                    </button>
                </div>

                <div className={`rounded-xl border-l-4 px-4 py-3 text-sm ${liveSite ? "border-utar-red bg-red-50 text-red-900" : "border-amber-500 bg-amber-50 text-amber-900"}`}>
                    {liveSite
                        ? "You are on the live site. Answers set to Live are what students see now. Answers set to Testing only show on the preview site only."
                        : "You are on a preview or test site. Answers set to Testing only or Live show here. Only answers set to Live show to students on the live site."}
                </div>

                <TryBox />

                {items.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">No pinned answers yet.</p>}
                {items.map((d) => (
                    <Editor
                        key={d.id || "new"}
                        draft={d}
                        departments={departments}
                        onSaved={() => load()}
                        onDiscard={() => setItems((x) => x.filter((i) => i !== d))}
                    />
                ))}
            </main>
        </div>
    );
}

function TryBox() {
    const [q, setQ] = useState("");
    const [res, setRes] = useState<any>(undefined);
    const [busy, setBusy] = useState(false);
    const run = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        const r = await fetch("/api/admin/pinned", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "try", question: q }) });
        setRes((await r.json()).match);
        setBusy(false);
    };
    return (
        <form onSubmit={run} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <label className="text-sm font-semibold text-utar-navy">Check a question</label>
            <p className="text-xs text-zinc-500">Type a question the way someone would ask it. This only checks the match; it does not ask the chatbot.</p>
            <div className="mt-2 flex gap-2">
                <input value={q} onChange={(e) => { setQ(e.target.value); setRes(undefined); }} placeholder="e.g. How can we book KB104 for filming?" className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
                <button disabled={!q.trim() || busy} className="inline-flex items-center gap-1.5 rounded-lg border border-utar-blue px-4 text-sm font-semibold text-utar-blue hover:bg-utar-mist disabled:opacity-50">
                    <Search className="h-4 w-4" /> Check
                </button>
            </div>
            {res === null && <p className="mt-3 text-sm text-zinc-600">No pinned answer matches. UTARCHAT would search its documents as usual.</p>}
            {res && (
                <div className="mt-3 rounded-lg bg-utar-mist p-3 text-sm">
                    <p>
                        Matches <b>{res.title}</b> ({res.score}% similar to “{res.example}”).{" "}
                        {res.status === "off" ? <span className="text-zinc-600">It is switched off, so it would not be used.</span> : res.status === "test" ? <span className="text-amber-700">Testing only.</span> : <span className="text-utar-red">Live.</span>}
                    </p>
                </div>
            )}
        </form>
    );
}

function Editor({ draft, departments, onSaved, onDiscard }: { draft: Draft; departments: { id: string; name: string }[]; onSaved: () => void; onDiscard: () => void }) {
    const [d, setD] = useState<Draft>(draft);
    const [lang, setLang] = useState<Lang>("en");
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const [busy, setBusy] = useState(false);
    const dirty = JSON.stringify(d) !== JSON.stringify(draft);

    const save = async (next: Draft = d) => {
        if (next.status === "live" && draft.status !== "live" && !confirm("Set this answer to Live? Every student who asks a matching question on the live site will get it.")) return;
        setBusy(true);
        setMsg(null);
        const res = await fetch("/api/admin/pinned", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "save", pinned: { ...next, id: next.isNew ? undefined : next.id } }),
        });
        const data = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return setMsg({ ok: false, text: data.error || "Could not save." });
        setMsg({ ok: true, text: "Saved. The chatbot uses it within 15 seconds." });
        onSaved();
    };
    const remove = async () => {
        if (d.isNew) return onDiscard();
        if (!confirm(`Delete "${d.title}"? This cannot be undone.`)) return;
        await fetch("/api/admin/pinned", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", id: d.id }) });
        onSaved();
    };
    const statusInfo = STATUS.find((s) => s.id === d.status)!;

    return (
        <section className={`overflow-hidden rounded-xl border bg-white shadow-sm ${d.status === "live" ? "border-utar-red" : "border-zinc-200"}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 bg-zinc-50 px-4 py-3">
                <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Short name, e.g. Launch demo: book KB104" className="min-w-[16rem] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-semibold" />
                <div className="inline-flex overflow-hidden rounded-lg border border-zinc-300 text-sm">
                    {STATUS.map((s) => (
                        <button key={s.id} type="button" onClick={() => setD({ ...d, status: s.id })} className={`px-3 py-1.5 ${d.status === s.id ? s.on + " font-semibold" : "bg-white text-zinc-600 hover:bg-zinc-100"}`}>
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>
            <div className="grid gap-4 p-4 md:grid-cols-[1fr_1.4fr]">
                <div className="space-y-3">
                    <label className="block text-sm">
                        <span className="font-semibold text-utar-navy">Example questions</span>
                        <span className="block text-xs text-zinc-500">One per line, in any language. Add short and long ways of asking.</span>
                        <textarea value={d.examples} onChange={(e) => setD({ ...d, examples: e.target.value })} rows={6} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
                    </label>
                    <label className="block text-sm">
                        <span className="font-semibold text-utar-navy">Answers as</span>
                        <span className="block text-xs text-zinc-500">The office shown while the answer is prepared.</span>
                        <select value={d.agentId} onChange={(e) => setD({ ...d, agentId: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm">
                            {departments.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                    </label>
                    <p className="text-xs text-zinc-500">{statusInfo.hint}</p>
                </div>
                <div>
                    <div className="mb-1 flex items-center justify-between">
                        <span className="text-sm font-semibold text-utar-navy">Answer</span>
                        <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 text-xs">
                            {LANGS.map((l) => (
                                <button key={l.id} type="button" onClick={() => setLang(l.id)} className={`rounded-md px-2.5 py-1 ${lang === l.id ? "bg-white font-semibold text-utar-navy shadow-sm" : "text-zinc-600"}`}>
                                    {l.label}
                                    {!d.answers[l.id].trim() && <span className="ml-1 text-zinc-400">(empty)</span>}
                                </button>
                            ))}
                        </div>
                    </div>
                    <textarea
                        value={d.answers[lang]}
                        onChange={(e) => setD({ ...d, answers: { ...d.answers, [lang]: e.target.value } })}
                        rows={13}
                        placeholder={lang === "en" ? "The full answer. Markdown works: ### headings, **bold**, - lists, [links](https://...), and **Next step:** at the end." : "Leave empty to use the English answer."}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-[13px] leading-relaxed"
                    />
                </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-4 py-3">
                <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-red-700">
                    <Trash2 className="h-4 w-4" /> {d.isNew ? "Discard" : "Delete"}
                </button>
                <div className="flex items-center gap-3">
                    {msg && <span className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>}
                    {d.updatedAt && !dirty && !msg && <span className="text-xs text-zinc-400">Saved {new Date(d.updatedAt).toLocaleString()}</span>}
                    <button type="button" disabled={busy || (!dirty && !d.isNew)} onClick={() => save()} className="rounded-lg bg-utar-navy px-5 py-2 text-sm font-semibold text-white hover:bg-utar-blue disabled:opacity-40">
                        {busy ? "Saving..." : "Save"}
                    </button>
                </div>
            </div>
        </section>
    );
}
