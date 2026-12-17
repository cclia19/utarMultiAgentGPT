"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Image as ImageIcon, Loader2, Lock, ThumbsDown, ThumbsUp } from "lucide-react";
import AdminNav from "../AdminNav";

type Status = "open" | "resolved" | "ignored";
type Item = {
    id: number;
    createdAt: string;
    env: string;
    rating: "like" | "dislike";
    question: string;
    answer: string;
    comment: string;
    agentLabel: string;
    agentId: string;
    sourceMode: string;
    citations: string[];
    sessionId: string | null;
    status: Status;
    note: string;
    source: "chat" | "sheet";
    hasScreenshot: boolean;
    screenshotUrl: string | null;
};

const STATUS: { id: Status; label: string; on: string }[] = [
    { id: "open", label: "Open", on: "bg-utar-red text-white" },
    { id: "resolved", label: "Resolved", on: "bg-emerald-600 text-white" },
    { id: "ignored", label: "Not an issue", on: "bg-zinc-600 text-white" },
];

const SOURCE: Record<string, string> = {
    fileSearch: "Department documents",
    webFallback: "Web search",
    generalWeb: "Web search",
    officialSchedule: "Bus timetable data",
    pinned: "Pinned answer",
    none: "No sources",
};

const fmt = (iso: string) => new Date(iso).toLocaleString("en-MY", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Admin only: thumbs up / down from students, with comments and screenshots. */
export default function FeedbackPage() {
    const [state, setState] = useState<"loading" | "ok" | "signin" | "forbidden">("loading");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [items, setItems] = useState<Item[]>([]);
    const [counts, setCounts] = useState({ open: 0, dislikes7d: 0, likes7d: 0 });
    const [siteEnv, setSiteEnv] = useState("production");
    const [rating, setRating] = useState("dislike");
    const [status, setStatus] = useState("open");
    const [env, setEnv] = useState("");
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setBusy(true);
        const qs = new URLSearchParams({ rating, status, ...(env ? { env } : {}) });
        const res = await fetch(`/api/admin/feedback?${qs}`, { cache: "no-store" });
        setBusy(false);
        if (!res.ok) return setState(res.status === 403 ? "forbidden" : "signin");
        const data = await res.json();
        setItems(data.items);
        setCounts(data.counts);
        setSiteEnv(data.siteEnv);
        if (!env) setEnv(data.filter.env);
        setState("ok");
    }, [rating, status, env]);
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
                    {state === "forbidden" && <p className="text-sm text-amber-700">You are signed in as a department. Feedback is reviewed by the UTARCHAT admin.</p>}
                    <input type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
                    {error && <p className="text-xs text-red-600">{error}</p>}
                    <button disabled={!password} className="w-full rounded-lg bg-utar-navy py-2 text-sm text-white disabled:opacity-50">Sign in</button>
                </form>
            </main>
        );

    const select = "rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm";
    return (
        <div className="min-h-screen bg-zinc-50">
            <AdminNav />
            <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
                <div>
                    <h1 className="text-xl font-bold text-utar-navy">Feedback</h1>
                    <p className="mt-1 max-w-2xl text-sm text-zinc-600">
                        Thumbs up and thumbs down from students, with their comments and a screenshot of the answer. Mark each thumbs-down as resolved once it is fixed, and add a note on what was done.
                    </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <Stat label="Open thumbs-down" value={counts.open} tone="text-utar-red" />
                    <Stat label="Thumbs-down, last 7 days" value={counts.dislikes7d} tone="text-utar-navy" />
                    <Stat label="Thumbs-up, last 7 days" value={counts.likes7d} tone="text-emerald-700" />
                </div>

                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
                    <select value={rating} onChange={(e) => setRating(e.target.value)} className={select} aria-label="Rating">
                        <option value="dislike">Thumbs-down</option>
                        <option value="like">Thumbs-up</option>
                        <option value="all">All ratings</option>
                    </select>
                    <select value={status} onChange={(e) => setStatus(e.target.value)} className={select} aria-label="Status">
                        <option value="open">Open</option>
                        <option value="resolved">Resolved</option>
                        <option value="ignored">Not an issue</option>
                        <option value="all">Any status</option>
                    </select>
                    <select value={env} onChange={(e) => setEnv(e.target.value)} className={select} aria-label="Site">
                        <option value="production">Live site</option>
                        <option value="preview">Preview site</option>
                        <option value="development">Local tests</option>
                        <option value="all">All sites</option>
                    </select>
                    <span className="ml-auto text-sm text-zinc-500">
                        {busy ? <Loader2 className="inline h-4 w-4 animate-spin" /> : `${items.length} shown`}
                        {siteEnv !== "production" && " · You are on a preview or test site"}
                    </span>
                </div>

                {items.length === 0 && <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">No feedback matches these filters.</p>}
                {items.map((it) => (
                    <Card key={it.id} item={it} onChanged={load} />
                ))}
            </main>
        </div>
    );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
    return (
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className={`text-2xl font-bold ${tone}`}>{value}</div>
            <div className="text-xs text-zinc-500">{label}</div>
        </div>
    );
}

function Card({ item, onChanged }: { item: Item; onChanged: () => void }) {
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState(item.note);
    const [saving, setSaving] = useState(false);
    const [turns, setTurns] = useState<{ at: string; question: string; office: string }[] | null>(null);
    const [shot, setShot] = useState(false);

    const save = async (patch: { status?: Status; note?: string }) => {
        setSaving(true);
        await fetch("/api/admin/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, ...patch }) });
        setSaving(false);
        onChanged();
    };
    const loadChat = async () => {
        const r = await fetch(`/api/admin/feedback?session=${encodeURIComponent(item.sessionId!)}`);
        setTurns((await r.json()).turns);
    };
    const dislike = item.rating === "dislike";

    return (
        <section className={`overflow-hidden rounded-xl border bg-white shadow-sm ${dislike && item.status === "open" ? "border-l-4 border-l-utar-red border-zinc-200" : "border-zinc-200"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        {dislike ? <ThumbsDown className="h-4 w-4 text-utar-red" /> : <ThumbsUp className="h-4 w-4 text-emerald-600" />}
                        <span>{fmt(item.createdAt)}</span>
                        <span>·</span>
                        <span className="font-medium text-zinc-700">{item.agentLabel || item.agentId}</span>
                        <span>·</span>
                        <span>{SOURCE[item.sourceMode] ?? item.sourceMode}</span>
                        {item.source === "sheet" && <span className="rounded bg-zinc-100 px-1.5 py-0.5">From the old Sheet</span>}
                        {item.env !== "production" && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">{item.env === "preview" ? "Preview site" : "Local test"}</span>}
                    </div>
                    <p className="mt-1.5 font-semibold text-zinc-900">{item.question || <span className="text-zinc-400">(no question)</span>}</p>
                    {item.comment ? (
                        <p className="mt-1 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">“{item.comment}”</p>
                    ) : (
                        <p className="mt-1 text-sm text-zinc-400">No comment</p>
                    )}
                </div>
                <div className="inline-flex overflow-hidden rounded-lg border border-zinc-300 text-xs">
                    {STATUS.map((s) => (
                        <button key={s.id} disabled={saving} onClick={() => save({ status: s.id })} className={`px-2.5 py-1.5 ${item.status === s.id ? s.on + " font-semibold" : "bg-white text-zinc-600 hover:bg-zinc-100"}`}>
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="px-4 pb-3 pt-2">
                <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-1 text-sm font-medium text-utar-blue hover:underline">
                    {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />} {open ? "Hide" : "Show"} the answer
                </button>
                {open && (
                    <div className="mt-2 space-y-3">
                        <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-zinc-50 p-3 font-sans text-[13px] leading-relaxed text-zinc-800">{item.answer}</pre>
                        {item.citations.length > 0 && (
                            <p className="text-xs text-zinc-500">
                                <b>Sources:</b> {item.citations.join(" · ")}
                            </p>
                        )}
                        {item.sessionId && (
                            <div className="text-sm">
                                {turns === null ? (
                                    <button onClick={loadChat} className="text-utar-blue hover:underline">Show the other questions in this chat</button>
                                ) : turns.length === 0 ? (
                                    <p className="text-zinc-500">No other questions logged for this chat.</p>
                                ) : (
                                    <ol className="list-decimal space-y-0.5 pl-5 text-zinc-700">
                                        {turns.map((t, i) => (
                                            <li key={i}>
                                                {t.question} <span className="text-xs text-zinc-400">({t.office || "routing"}, {fmt(t.at)})</span>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 bg-zinc-50 px-4 py-2.5">
                {item.screenshotUrl ? (
                    <a href={item.screenshotUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-utar-blue hover:underline">
                        <ImageIcon className="h-4 w-4" /> Screenshot (Google Drive) <ExternalLink className="h-3 w-3" />
                    </a>
                ) : item.hasScreenshot ? (
                    <button onClick={() => setShot(!shot)} className="inline-flex items-center gap-1 text-sm text-utar-blue hover:underline">
                        <ImageIcon className="h-4 w-4" /> {shot ? "Hide" : "Show"} screenshot
                    </button>
                ) : null}
                <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    onBlur={() => note !== item.note && save({ note })}
                    placeholder="Note, e.g. what was fixed or which department to ask"
                    className="min-w-[14rem] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm"
                />
                {saving && <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />}
            </div>
            {shot && (
                <div className="max-h-[40rem] overflow-auto border-t border-zinc-100 bg-zinc-100 p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/admin/feedback?screenshot=${item.id}`} alt="What the student saw" className="mx-auto w-full max-w-[680px] rounded-lg shadow-sm" />
                </div>
            )}
        </section>
    );
}
