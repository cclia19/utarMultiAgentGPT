"use client";

import { useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, FileUp, Loader2, X } from "lucide-react";
import { convertUpload } from "@/lib/kb/convert";
import { unreadableReason } from "@/lib/kb/readability";
import { AUDIENCES, CAMPUSES, DOC_TYPES, detailsProblem } from "@/lib/kb/uploadDetails";

/**
 * The guided upload: 1 what is it → 2 the file → 3 check and upload.
 * Used for a new document, a new version of one, or replacing an old upload.
 */

export type WizardTarget =
    | { kind: "new" }
    | { kind: "version"; key: string; title: string }
    | { kind: "replace"; legacyName: string; title: string };

type Result = { ok: boolean; text: string };

const TYPE_EMOJI: Record<string, string> = { procedure: "🪜", guideline: "📏", form: "📝", fees: "💰", schedule: "🗓️", faq: "❓", contacts: "📞", handbook: "📘" };
const AUDIENCE_EMOJI: Record<string, string> = { students: "🎓", staff: "💼", both: "👥", public: "🌏" };
const CAMPUS_EMOJI: Record<string, string> = { kampar: "🏞️", "sungai-long": "🏙️", both: "🏫" };

const fmtSize = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} kB`);

function Choice({ on, onClick, emoji, label, hint }: { on: boolean; onClick: () => void; emoji: string; label: string; hint?: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`relative rounded-xl border-2 p-3 text-left transition ${on ? "border-blue-600 bg-blue-50 shadow-sm" : "border-zinc-200 bg-white hover:border-zinc-300"}`}
        >
            {on && (
                <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Check className="h-3 w-3" />
                </span>
            )}
            <div className="text-2xl">{emoji}</div>
            <div className="mt-1 text-sm font-semibold text-zinc-900">{label}</div>
            {hint && <div className="text-xs text-zinc-500">{hint}</div>}
        </button>
    );
}

export default function UploadWizard({
    unit,
    target,
    onClose,
    onDone,
}: {
    unit: { id: string; name: string; shortLabel: string };
    target: WizardTarget;
    onClose: () => void;
    onDone: (result: Result) => void;
}) {
    const [step, setStep] = useState(1);
    const [docType, setDocType] = useState("");
    const [audience, setAudience] = useState("");
    const [campus, setCampus] = useState("");
    const [effective, setEffective] = useState("");
    const [validUntil, setValidUntil] = useState("");
    const [title, setTitle] = useState(target.kind === "new" ? "" : target.title);
    const [file, setFile] = useState<File | null>(null);
    const [check, setCheck] = useState<{ ok: boolean; text: string; preview?: string } | null>(null);
    const [checking, setChecking] = useState(false);
    const [note, setNote] = useState("");
    const [author, setAuthor] = useState(() => {
        try {
            return localStorage.getItem("kb-admin-author") ?? "";
        } catch {
            return "";
        }
    });
    const [ticks, setTicks] = useState({ official: false, current: false, noPersonal: false });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [dragging, setDragging] = useState(false);
    const input = useRef<HTMLInputElement>(null);

    const chooseFile = async (f: File | null) => {
        setFile(f);
        setCheck(null);
        if (!f) return;
        if (!/\.(pdf|docx|md|markdown|txt|html?)$/i.test(f.name)) return setCheck({ ok: false, text: "This file type cannot be read. Save it as Word (.docx) or PDF first." });
        setChecking(true);
        try {
            const converted = await convertUpload(f.name, new Uint8Array(await f.arrayBuffer()), title || f.name);
            if (converted.file) {
                if (f.size > 4 * 1024 * 1024) setCheck({ ok: false, text: "This PDF is larger than 4 MB. Upload the Word file instead, or split the PDF." });
                else setCheck({ ok: true, text: `PDF, ${fmtSize(f.size)}. Quick test: open it and try to highlight a sentence with your mouse. If you can't, it is a scan: upload the Word file instead.` });
            } else {
                const problem = unreadableReason(converted.text);
                setCheck(
                    problem
                        ? { ok: false, text: `This file cannot be used: ${problem}`, preview: converted.text.slice(0, 500) }
                        : { ok: true, text: `Readable · ${converted.text.length.toLocaleString()} characters. This is what UTARCHAT will read:`, preview: converted.text.slice(0, 500) }
                );
            }
            if (!title && target.kind === "new") setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim());
        } catch (err: any) {
            setCheck({ ok: false, text: `Could not read this file: ${err?.message || err}` });
        } finally {
            setChecking(false);
        }
    };

    const detailsError = detailsProblem({ docType, audience, campus, effective: effective || undefined, validUntil: validUntil || undefined });
    const step2Error = !title.trim() ? "Give the document a title" : !file ? "Choose a file" : checking ? "Reading the file…" : check && !check.ok ? "Choose a readable file" : "";
    const step3Error = !author.trim() ? "Enter your name" : !(ticks.official && ticks.current && ticks.noPersonal) ? "Tick all three boxes" : "";

    const submit = async () => {
        if (!file) return;
        setBusy(true);
        setError("");
        try {
            try {
                localStorage.setItem("kb-admin-author", author);
            } catch {
                // not remembered
            }
            const form = new FormData();
            Object.entries({ unit: unit.id, title, author, note, docType, audience, campus, effective, validUntil }).forEach(([k, v]) => form.set(k, v));
            const converted = await convertUpload(file.name, new Uint8Array(await file.arrayBuffer()), title);
            if (converted.file) form.set("file", file);
            else {
                form.set("text", converted.text);
                form.set("sourceName", file.name);
            }
            if (target.kind === "version") form.set("key", target.key);
            if (target.kind === "replace") form.set("replaceLegacy", target.legacyName);
            const res = await fetch("/api/admin/kb/upload", { method: "POST", body: form });
            const data = await res.json().catch(() => ({}));
            if (!res.ok && !data.item) throw new Error(data?.error || `HTTP ${res.status}`);
            const item = data.item;
            onDone(
                item.outcome === "failed"
                    ? { ok: false, text: `“${title}” could not be published: ${item.detail ?? "unknown error"}` }
                    : item.outcome === "unchanged"
                      ? { ok: true, text: `“${title}” is the same as the live version, so nothing changed.` }
                      : {
                            ok: true,
                            text: `“${title}” is live as version ${item.version}.${data.replaced?.outcome === "retired" ? " The old upload it replaces was removed." : ""} Try asking UTARCHAT about it in a few minutes.`,
                        }
            );
        } catch (err: any) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const heading = target.kind === "new" ? `Upload a document to ${unit.shortLabel}` : target.kind === "version" ? `New version of “${target.title}”` : `Replace the old upload “${target.title}”`;
    const steps = ["About the document", "The file", "Check and upload"];

    return (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-zinc-900/40 px-3 py-6 backdrop-blur-sm sm:py-12">
            <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-6 pb-4 pt-5">
                    <div>
                        <div className="text-xs font-medium uppercase tracking-wide text-blue-600">Step {step} of 3</div>
                        <h2 className="text-lg font-bold text-zinc-900">{heading}</h2>
                    </div>
                    <button onClick={onClose} className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700" aria-label="Close">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* progress */}
                <div className="flex gap-2 px-6 pt-4">
                    {steps.map((s, i) => (
                        <div key={s} className="flex-1">
                            <div className={`h-1.5 rounded-full ${i + 1 <= step ? "bg-blue-600" : "bg-zinc-200"}`} />
                            <div className={`mt-1 text-xs ${i + 1 === step ? "font-semibold text-zinc-900" : "text-zinc-400"}`}>
                                {i + 1 < step ? "✓ " : ""}
                                {s}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="space-y-5 px-6 py-5">
                    {step === 1 && (
                        <>
                            <div>
                                <div className="mb-2 text-sm font-semibold text-zinc-900">What kind of document is it?</div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {DOC_TYPES.map((t) => (
                                        <Choice key={t.id} on={docType === t.id} onClick={() => setDocType(t.id)} emoji={TYPE_EMOJI[t.id]} label={t.label} />
                                    ))}
                                </div>
                                {docType && <p className="mt-1.5 text-xs text-zinc-500">Example: {DOC_TYPES.find((t) => t.id === docType)?.example}</p>}
                            </div>
                            <div>
                                <div className="mb-2 text-sm font-semibold text-zinc-900">Who is it for?</div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {AUDIENCES.map((a) => (
                                        <Choice key={a.id} on={audience === a.id} onClick={() => setAudience(a.id)} emoji={AUDIENCE_EMOJI[a.id]} label={a.label} />
                                    ))}
                                </div>
                            </div>
                            <div>
                                <div className="mb-2 text-sm font-semibold text-zinc-900">Which campus does it apply to?</div>
                                <div className="grid grid-cols-3 gap-2">
                                    {CAMPUSES.map((c) => (
                                        <Choice key={c.id} on={campus === c.id} onClick={() => setCampus(c.id)} emoji={CAMPUS_EMOJI[c.id]} label={c.label} />
                                    ))}
                                </div>
                            </div>
                            <div>
                                <div className="mb-2 text-sm font-semibold text-zinc-900">
                                    Dates <span className="font-normal text-zinc-400">(only if the document has them)</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <label className="text-xs text-zinc-500">
                                        Starts from
                                        <input type="date" value={effective} onChange={(e) => setEffective(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-800" />
                                    </label>
                                    <label className="text-xs text-zinc-500">
                                        Valid until
                                        <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-800" />
                                    </label>
                                </div>
                            </div>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <div
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragging(true);
                                }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setDragging(false);
                                    chooseFile(e.dataTransfer.files?.[0] ?? null);
                                }}
                                onClick={() => input.current?.click()}
                                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
                                    dragging ? "border-blue-500 bg-blue-50" : file ? "border-zinc-300 bg-zinc-50" : "border-zinc-300 hover:border-blue-400 hover:bg-blue-50/40"
                                }`}
                            >
                                <input ref={input} type="file" accept=".pdf,.docx,.md,.markdown,.txt,.html,.htm" className="hidden" onChange={(e) => chooseFile(e.target.files?.[0] ?? null)} />
                                {checking ? <Loader2 className="h-8 w-8 animate-spin text-blue-600" /> : <FileUp className="h-8 w-8 text-blue-600" />}
                                {file ? (
                                    <>
                                        <div className="mt-2 font-semibold text-zinc-900">{file.name}</div>
                                        <div className="text-xs text-zinc-500">{fmtSize(file.size)} · click to choose a different file</div>
                                    </>
                                ) : (
                                    <>
                                        <div className="mt-2 font-semibold text-zinc-900">Drag the file here, or click to choose</div>
                                        <div className="text-xs text-zinc-500">Word (.docx) works best · PDF saved from Word, up to 4 MB · Excel or PowerPoint: save as PDF first</div>
                                    </>
                                )}
                            </div>

                            {check && (
                                <div className={`rounded-2xl border p-3 text-sm ${check.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
                                    <div className="flex gap-2">
                                        {check.ok ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />}
                                        <span>{check.text}</span>
                                    </div>
                                    {check.preview && <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-2 text-xs text-zinc-700">{check.preview}</pre>}
                                </div>
                            )}

                            {target.kind === "new" ? (
                                <label className="block text-sm font-semibold text-zinc-900">
                                    Title
                                    <input
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="Official name and year, e.g. Procedure for Booking of UTAR Bus (2026)"
                                        className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-normal"
                                    />
                                    <span className="mt-1 block text-xs font-normal text-zinc-500">Use the document&apos;s official name and year, not the file name.</span>
                                </label>
                            ) : (
                                <div className="rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
                                    Title: <b>{title}</b>
                                </div>
                            )}
                            <label className="block text-sm font-semibold text-zinc-900">
                                What changed? <span className="font-normal text-zinc-400">(optional)</span>
                                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. New fees from October 2026" className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-normal" />
                            </label>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <div className="rounded-2xl bg-zinc-50 p-4 text-sm">
                                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">You are uploading</div>
                                <div className="text-base font-semibold text-zinc-900">{title}</div>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {[
                                        `${TYPE_EMOJI[docType]} ${DOC_TYPES.find((t) => t.id === docType)?.label}`,
                                        `${AUDIENCE_EMOJI[audience]} ${AUDIENCES.find((a) => a.id === audience)?.label}`,
                                        `${CAMPUS_EMOJI[campus]} ${CAMPUSES.find((c) => c.id === campus)?.label}`,
                                        effective ? `🗓️ from ${effective}` : "",
                                        validUntil ? `⏳ until ${validUntil}` : "",
                                        file ? `📎 ${file.name}` : "",
                                    ]
                                        .filter(Boolean)
                                        .map((x) => (
                                            <span key={x} className="rounded-full border border-zinc-200 bg-white px-2.5 py-0.5 text-xs text-zinc-700">
                                                {x}
                                            </span>
                                        ))}
                                </div>
                                <div className="mt-2 text-xs text-zinc-500">Department: {unit.name}</div>
                            </div>
                            <div className="space-y-2">
                                <div className="text-sm font-semibold text-zinc-900">Please confirm</div>
                                {(
                                    [
                                        ["official", "📄", "This is the official document itself, not an AI summary, a scan or a copy from another system."],
                                        ["current", "✅", "It is the current, approved version."],
                                        ["noPersonal", "🔒", "It contains no personal data (name lists, IC or student ID numbers, results)."],
                                    ] as const
                                ).map(([k, e, label]) => (
                                    <label
                                        key={k}
                                        className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 text-sm transition ${ticks[k] ? "border-emerald-500 bg-emerald-50" : "border-zinc-200 hover:border-zinc-300"}`}
                                    >
                                        <input type="checkbox" checked={ticks[k]} onChange={(ev) => setTicks((t) => ({ ...t, [k]: ev.target.checked }))} className="mt-0.5 h-4 w-4" />
                                        <span className="text-lg leading-none">{e}</span>
                                        <span className="text-zinc-800">{label}</span>
                                    </label>
                                ))}
                            </div>
                            <label className="block text-sm font-semibold text-zinc-900">
                                Your name
                                <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="e.g. Tan Mei Ling" className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-normal" />
                                <span className="mt-1 block text-xs font-normal text-zinc-500">Kept in the document&apos;s history so colleagues know who uploaded it.</span>
                            </label>
                            {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
                        </>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3 rounded-b-3xl border-t border-zinc-100 bg-zinc-50 px-6 py-4">
                    <button
                        type="button"
                        onClick={() => (step === 1 ? onClose() : setStep(step - 1))}
                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-100"
                    >
                        <ArrowLeft className="h-4 w-4" /> {step === 1 ? "Cancel" : "Back"}
                    </button>
                    {step < 3 ? (
                        <button
                            type="button"
                            disabled={Boolean(step === 1 ? detailsError : step2Error)}
                            onClick={() => setStep(step + 1)}
                            className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-zinc-300"
                        >
                            {(step === 1 ? detailsError : step2Error) || "Next"} <ArrowRight className="h-4 w-4" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={busy || Boolean(step3Error)}
                            onClick={submit}
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:bg-zinc-300"
                        >
                            {busy ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading… about a minute
                                </>
                            ) : (
                                step3Error || (
                                    <>
                                        <FileUp className="h-4 w-4" /> Upload now
                                    </>
                                )
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
