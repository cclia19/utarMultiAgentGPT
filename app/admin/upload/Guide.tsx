import { ArrowDown, ArrowRight, Check, LifeBuoy, X } from "lucide-react";
import { DOC_TYPES } from "@/lib/kb/uploadDetails";

/**
 * "How to upload": a picture-first guide for department admin staff (no
 * technical background assumed). Shown before sign-in at
 * /admin/upload/guide and as the "Upload guide" tab after.
 */

const TYPE_EMOJI: Record<string, string> = {
    procedure: "🪜",
    guideline: "📏",
    form: "📝",
    fees: "💰",
    schedule: "🗓️",
    faq: "❓",
    contacts: "📞",
    handbook: "📘",
};

const SECTIONS = [
    ["how", "How it works"],
    ["what", "What to upload"],
    ["files", "Which files"],
    ["good", "A good document"],
    ["steps", "Upload in 5 steps"],
    ["update", "Keep it up to date"],
    ["refused", "If it is refused"],
] as const;

function Card({ id, emoji, title, subtitle, children }: { id: string; emoji: string; title: string; subtitle?: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-4 rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-5 flex items-start gap-3">
                <span className="text-3xl leading-none sm:text-4xl" aria-hidden>
                    {emoji}
                </span>
                <div>
                    <h2 className="text-lg font-bold text-zinc-900 sm:text-xl">{title}</h2>
                    {subtitle && <p className="text-sm text-zinc-500">{subtitle}</p>}
                </div>
            </div>
            {children}
        </section>
    );
}

/** A sheet of paper, for showing what a document looks like. */
function Paper({ tone, label, lines, verdict }: { tone: "good" | "bad"; label: string; lines: React.ReactNode[]; verdict: string }) {
    const good = tone === "good";
    return (
        <div className={`relative rounded-2xl border-2 p-4 ${good ? "border-emerald-300 bg-emerald-50/40" : "border-red-300 bg-red-50/40"}`}>
            <span className={`absolute -top-3 left-4 rounded-full px-3 py-0.5 text-xs font-bold text-white ${good ? "bg-emerald-600" : "bg-red-600"}`}>
                {good ? "✓ " : "✗ "}
                {label}
            </span>
            <div className="mt-2 space-y-1.5 rounded-lg border border-zinc-200 bg-white p-3 font-serif text-[13px] text-zinc-700 shadow-sm">{lines.map((l, i) => <div key={i}>{l}</div>)}</div>
            <p className={`mt-2 text-sm ${good ? "text-emerald-800" : "text-red-800"}`}>{verdict}</p>
        </div>
    );
}

/** A small drawing of part of the upload page. */
function Screen({ children }: { children: React.ReactNode }) {
    return (
        <div className="rounded-xl border border-zinc-300 bg-zinc-50 shadow-inner">
            <div className="flex gap-1 border-b border-zinc-200 px-2 py-1.5">
                <span className="h-2 w-2 rounded-full bg-red-300" />
                <span className="h-2 w-2 rounded-full bg-amber-300" />
                <span className="h-2 w-2 rounded-full bg-emerald-300" />
            </div>
            <div className="space-y-1.5 p-3">{children}</div>
        </div>
    );
}
function Field({ label, value, on }: { label: string; value: string; on?: boolean }) {
    return (
        <div className={`rounded-md border px-2 py-1.5 text-xs ${on ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200" : "border-zinc-200 bg-white"}`}>
            <div className="text-[10px] uppercase tracking-wide text-zinc-400">{label}</div>
            <div className="text-zinc-800">{value}</div>
        </div>
    );
}
function Btn({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
    return <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-medium ${dark ? "bg-zinc-900 text-white" : "border border-zinc-300 bg-white text-zinc-700"}`}>{children}</span>;
}

function Step({ n, title, children, screen, tip }: { n: number; title: string; children: React.ReactNode; screen: React.ReactNode; tip?: string }) {
    return (
        <div className="grid gap-4 rounded-2xl border border-zinc-200 p-4 sm:grid-cols-[1fr_250px] sm:p-5">
            <div className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-xl font-bold text-white shadow">{n}</span>
                <div className="space-y-2">
                    <h3 className="text-base font-bold text-zinc-900">{title}</h3>
                    <div className="space-y-1.5 text-sm leading-relaxed text-zinc-700">{children}</div>
                    {tip && <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">💡 {tip}</div>}
                </div>
            </div>
            <Screen>{screen}</Screen>
        </div>
    );
}

export default function UploadGuide({ compact = false }: { compact?: boolean }) {
    return (
        <div className="space-y-5">
            {!compact && (
                <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-600 p-6 text-white shadow sm:p-8">
                    <div className="text-sm font-medium text-blue-100">📚 UTARCHAT upload guide · about 5 minutes</div>
                    <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Help UTARCHAT answer questions about your department</h1>
                    <p className="mt-2 max-w-2xl text-blue-100">
                        UTARCHAT answers students and staff using the documents departments upload here, then UTAR&apos;s official web pages. If your document is clear and
                        up to date, the answers will be too.
                    </p>
                    <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        {[
                            ["📄", "Upload the original file", "The real Word or PDF, not a summary, scan or copy."],
                            ["✂️", "One topic per document", "Bus charges and bus schedule are two uploads."],
                            ["👥", "Say who it is for", "Students or staff? Which campus? From when?"],
                        ].map(([e, t, d]) => (
                            <div key={t} className="rounded-2xl bg-white/15 p-4 backdrop-blur">
                                <div className="text-2xl">{e}</div>
                                <div className="mt-1 font-semibold">{t}</div>
                                <div className="text-sm text-blue-100">{d}</div>
                            </div>
                        ))}
                    </div>
                    <p className="mt-3 text-xs text-blue-200">These are the 3 golden rules. The rest of this guide explains them with examples.</p>
                </header>
            )}

            <nav className="flex flex-wrap gap-2">
                {SECTIONS.map(([id, label], i) => (
                    <a key={id} href={`#${id}`} className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-sm text-zinc-700 shadow-sm hover:border-blue-300 hover:text-blue-700">
                        {i + 1}. {label}
                    </a>
                ))}
            </nav>

            {/* 1 */}
            <Card id="how" emoji="🔄" title="1. How it works" subtitle="Your document is the chatbot's only source about your department.">
                <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
                    {[
                        ["📄", "You upload", "the official Word or PDF file", "bg-blue-50 border-blue-200"],
                        ["🔍", "UTARCHAT checks it", "that the text can be read, then stores it", "bg-violet-50 border-violet-200"],
                        ["🙋", "A student asks", "“How do I book the UTAR bus?”", "bg-amber-50 border-amber-200"],
                        ["✅", "UTARCHAT answers", "from your file, with your form numbers and contacts", "bg-emerald-50 border-emerald-200"],
                    ].flatMap(([e, t, d, c], i) => [
                        <div key={t} className={`rounded-2xl border p-4 text-center ${c}`}>
                            <div className="text-3xl">{e}</div>
                            <div className="mt-1 text-sm font-bold text-zinc-900">{t}</div>
                            <div className="text-xs text-zinc-600">{d}</div>
                        </div>,
                        i < 3 ? (
                            <div key={`a${i}`} className="flex justify-center text-zinc-300">
                                <ArrowRight className="hidden h-6 w-6 sm:block" />
                                <ArrowDown className="h-6 w-6 sm:hidden" />
                            </div>
                        ) : null,
                    ])}
                </div>
                <div className="mt-4 rounded-2xl bg-zinc-900 p-4 text-sm text-zinc-100">
                    <b className="text-white">⚠️ Remember:</b> the chatbot only knows what is <u>written</u> in your file. If the booking form number, the fee or the office phone number is not in
                    the document, UTARCHAT cannot tell students.
                </div>
            </Card>

            {/* 2 */}
            <Card id="what" emoji="🗂️" title="2. What to upload" subtitle="Pick the type that fits when you upload. Examples below.">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {DOC_TYPES.map((t) => (
                        <div key={t.id} className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                            <div className="text-3xl">{TYPE_EMOJI[t.id] ?? "📄"}</div>
                            <div className="mt-1 text-sm font-bold text-zinc-900">{t.label}</div>
                            <div className="mt-1 text-xs text-zinc-600">
                                e.g. <i>{t.example}</i>
                            </div>
                        </div>
                    ))}
                </div>
                <p className="mt-3 text-sm text-zinc-600">
                    Good things to upload: steps people follow, official guidelines and rules, forms (with how to fill them in and where to submit), fees, schedules, the questions
                    your office answers again and again, and contacts, office hours and locations for each campus.
                </p>

                <h3 className="mb-3 mt-6 flex items-center gap-2 text-base font-bold text-red-700">
                    <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">NEVER</span> Do not upload these
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                        ["🤖", "AI-written summaries", "or rewritten copies. Upload the original document itself."],
                        ["📷", "Scans or photos", "of paper documents. The chatbot cannot read the text in a picture."],
                        ["💻", "Text copied out of another system", "or program. It arrives full of codes and cannot be read."],
                        ["🔒", "Personal data", "name lists, IC or student ID numbers, results."],
                        ["🚧", "Drafts, minutes, internal memos", "or anything not yet approved."],
                        ["🗑️", "Out-of-date versions", "Replace them instead (see section 6)."],
                    ].map(([e, t, d]) => (
                        <div key={t} className="flex gap-3 rounded-2xl border border-red-200 bg-red-50/50 p-4">
                            <div className="relative text-3xl">
                                {e}
                                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white">
                                    <X className="h-3 w-3" />
                                </span>
                            </div>
                            <div className="text-sm">
                                <div className="font-bold text-zinc-900">{t}</div>
                                <div className="text-zinc-600">{d}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </Card>

            {/* 3 */}
            <Card id="files" emoji="🚦" title="3. Which files work" subtitle="Green means go. Red means convert it first.">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                        ["🟢", "Word (.docx)", "BEST", "Tables stay row by row. Pictures are left out, so put important information in words.", "border-emerald-300 bg-emerald-50"],
                        ["🟢", "PDF", "YES", "Must be saved from Word, not scanned. Up to 4 MB. Test: can you highlight the text with your mouse?", "border-emerald-300 bg-emerald-50"],
                        ["🟢", "Text, Markdown, web page", "YES", ".txt, .md, .html", "border-emerald-300 bg-emerald-50"],
                        ["🔴", "Excel, PowerPoint, images", "NO", "Save as PDF first (File → Save As → PDF), or copy the table into Word.", "border-red-300 bg-red-50"],
                    ].map(([light, name, verdict, note, c]) => (
                        <div key={name} className={`rounded-2xl border-2 p-4 ${c}`}>
                            <div className="flex items-center justify-between">
                                <span className="text-2xl">{light}</span>
                                <span className="text-xs font-bold tracking-wide text-zinc-600">{verdict}</span>
                            </div>
                            <div className="mt-2 font-bold text-zinc-900">{name}</div>
                            <div className="mt-1 text-sm text-zinc-600">{note}</div>
                        </div>
                    ))}
                </div>
            </Card>

            {/* 4 */}
            <Card id="good" emoji="⭐" title="4. What a good document looks like" subtitle="Three habits make the biggest difference.">
                <div className="grid gap-4 lg:grid-cols-3">
                    <div className="rounded-2xl bg-zinc-50 p-4">
                        <div className="text-sm font-bold">✂️ One topic per document</div>
                        <div className="my-3 flex items-center justify-center gap-2 text-center text-xs">
                            <div className="rounded-lg border-2 border-red-300 bg-white px-2 py-3">
                                📄 Bus
                                <br />
                                everything
                            </div>
                            <ArrowRight className="h-4 w-4 text-zinc-400" />
                            <div className="space-y-1">
                                <div className="rounded-lg border-2 border-emerald-300 bg-white px-2 py-1">📄 Bus Rental Charges</div>
                                <div className="rounded-lg border-2 border-emerald-300 bg-white px-2 py-1">📄 Bus Schedule</div>
                            </div>
                        </div>
                        <p className="text-sm text-zinc-600">Two uploads, not one file with everything. A student asking about charges then gets the charges, not the timetable.</p>
                    </div>
                    <div className="rounded-2xl bg-zinc-50 p-4">
                        <div className="text-sm font-bold">👥 Say who it applies to</div>
                        <div className="my-3 flex flex-wrap justify-center gap-1.5 text-xs">
                            {["Students", "Staff", "Kampar", "Sungai Long", "Undergraduate", "Postgraduate", "Foundation"].map((x) => (
                                <span key={x} className="rounded-full border border-blue-200 bg-white px-2 py-0.5 text-blue-800">
                                    {x}
                                </span>
                            ))}
                        </div>
                        <p className="text-sm text-zinc-600">The upload form asks for this, and the chatbot repeats it in its answers, so nobody applies a Kampar rule at Sungai Long.</p>
                    </div>
                    <div className="rounded-2xl bg-zinc-50 p-4">
                        <div className="text-sm font-bold">🔢 Include the details people ask for</div>
                        <ul className="my-3 grid grid-cols-2 gap-1 text-xs text-zinc-700">
                            {["Numbered steps", "Form numbers (FM-DGS-100)", "Fees", "Deadlines", "Office & location", "Phone & email"].map((x) => (
                                <li key={x} className="flex items-center gap-1">
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    {x}
                                </li>
                            ))}
                        </ul>
                        <p className="text-sm text-zinc-600">Use real tables, not pictures of tables.</p>
                    </div>
                </div>

                <div className="mt-6 grid gap-5 md:grid-cols-2">
                    <Paper
                        tone="bad"
                        label="Hard to answer from"
                        lines={[<b key="t">Notice 3 (final) v2</b>, "Please refer to the attached form.", <span key="p" className="inline-block rounded bg-zinc-200 px-2 py-3 text-xs text-zinc-500">🖼️ photo of a fee table</span>]}
                        verdict="Unclear title, the steps are in another file, and the fees are a picture the chatbot cannot read."
                    />
                    <Paper
                        tone="good"
                        label="Easy to answer from"
                        lines={[
                            <b key="t">Procedure for Booking of UTAR Vehicle (2026)</b>,
                            "1. Fill in form FM-DGS-100 and submit it to the DGS office…",
                            "Contact: DGS Kampar office: phone, email, office hours",
                        ]}
                        verdict="Official name and year, numbered steps with the form number, and who to contact."
                    />
                </div>
            </Card>

            {/* 5 */}
            <Card id="steps" emoji="🪜" title="5. Upload in 5 steps" subtitle="The drawings on the right show where to click.">
                <div className="space-y-3">
                    <Step
                        n={1}
                        title="Sign in with your department's account"
                        tip="Change the password after your first sign-in: “Change password”, top right."
                        screen={
                            <>
                                <Field label="Username" value="dgskprchatbot" on />
                                <Field label="Password" value="••••••••••" />
                                <div className="text-center">
                                    <Btn dark>Sign in</Btn>
                                </div>
                            </>
                        }
                    >
                        <p>
                            Your username is your department&apos;s short name plus “chatbot”. For example <b>dgskprchatbot</b> (DGS Kampar), <b>dgsslchatbot</b> (DGS Sungai Long) or{" "}
                            <b>fictchatbot</b> (FICT).
                        </p>
                        <p>The UTARCHAT admin gives you the first password.</p>
                    </Step>
                    <Step
                        n={2}
                        title="Describe the document"
                        screen={
                            <>
                                <Field label="What kind of document" value="Procedure / how-to" on />
                                <Field label="Who is it for" value="Students and staff" on />
                                <Field label="Which campus" value="Kampar campus" on />
                                <Field label="Effective from" value="01/10/2026" />
                            </>
                        }
                    >
                        <p>Choose the type, who it is for and the campus. If the document has them, add the date it starts and the date it ends.</p>
                    </Step>
                    <Step
                        n={3}
                        title="Give it a clear title and choose the file"
                        tip="If you see a red message instead, the file cannot be read. Section 7 tells you what to do."
                        screen={
                            <>
                                <Field label="Title" value="Procedure for Booking of UTAR Bus (2026)" on />
                                <Field label="File" value="UTAR-Bus-Booking.docx" on />
                                <div className="rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-xs text-emerald-800">✓ Readable · 4,210 characters</div>
                            </>
                        }
                    >
                        <p>Use the document&apos;s official name and year.</p>
                        <p>The page reads the file straight away and shows a green box with what UTARCHAT will see. Glance at it to check it is the right file.</p>
                    </Step>
                    <Step
                        n={4}
                        title="Tick the checklist and press Upload"
                        screen={
                            <>
                                <div className="text-xs text-zinc-700">☑ Official document, not a summary</div>
                                <div className="text-xs text-zinc-700">☑ Current, approved version</div>
                                <div className="text-xs text-zinc-700">☑ No personal data</div>
                                <div className="text-center">
                                    <Btn dark>Upload</Btn>
                                </div>
                            </>
                        }
                    >
                        <p>Confirm it is the official, current version and has no personal data. Saving takes about a minute; keep the page open until you see the green message.</p>
                    </Step>
                    <Step
                        n={5}
                        title="Test it in UTARCHAT"
                        screen={
                            <>
                                <div className="ml-auto w-fit rounded-2xl rounded-br-sm bg-blue-600 px-3 py-1.5 text-xs text-white">How do I book the UTAR bus?</div>
                                <div className="w-fit rounded-2xl rounded-bl-sm bg-white px-3 py-1.5 text-xs text-zinc-700 shadow-sm">Fill in the booking form and…</div>
                            </>
                        }
                    >
                        <p>A few minutes later, ask the chatbot a question your document answers.</p>
                        <p>If the answer is wrong or missing, check that the detail is actually written in the document, then upload a new version.</p>
                    </Step>
                </div>
            </Card>

            {/* 6 */}
            <Card id="update" emoji="🔁" title="6. Keep it up to date" subtitle="Find the situation, press the button.">
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {[
                        ["✏️", "The document changed", "New version", "Press it next to the document and upload the new file. Students get the new one at once; the old one is kept in History."],
                        ["↩️", "I made a mistake", "History → Make live again", "Brings back any earlier version in one click."],
                        ["🚫", "It is no longer valid", "Remove", "Takes it out of the chatbot. You can still bring it back from History."],
                        ["📦", "It came from the old uploader", "Replace with new version", "Old uploads are listed under your documents. Upload the original file to replace each one."],
                    ].map(([e, situation, button, what]) => (
                        <div key={situation} className="flex flex-col rounded-2xl border border-zinc-200 p-4">
                            <div className="text-3xl">{e}</div>
                            <div className="mt-1 text-sm text-zinc-500">If…</div>
                            <div className="font-bold text-zinc-900">{situation}</div>
                            <div className="my-2 text-sm text-zinc-500">press</div>
                            <div>
                                <Btn>{button}</Btn>
                            </div>
                            <p className="mt-2 text-sm text-zinc-600">{what}</p>
                        </div>
                    ))}
                </div>
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <span className="text-3xl">🗓️</span>
                    <span>
                        <b>Every new trimester:</b> look through your documents. Schedules, fees and deadlines change most often.
                    </span>
                </div>
            </Card>

            {/* 7 */}
            <Card id="refused" emoji="🛑" title="7. If your upload is refused" subtitle="The red message tells you why. Here is what to do.">
                <div className="overflow-hidden rounded-2xl border border-zinc-200">
                    {[
                        ["“Almost no text could be read”", "It is a scan or a picture.", "Upload the original Word file, or a PDF saved from Word."],
                        ["“Full of escape codes” or “wrapped in quotes”", "The text was saved by a computer program.", "Upload the original document instead."],
                        ["“Broken characters”", "The file was saved with the wrong settings.", "Save it again as Word or PDF and upload that."],
                        ["“Letters are split apart” (U T A R)", "The PDF was made in an unusual way.", "Save the PDF again from Word, or upload the Word file."],
                        ["“PDF is larger than 4 MB”", "The file is too big.", "Upload the Word file instead, or split the PDF."],
                    ].map(([msg, why, fix], i) => (
                        <div key={msg} className={`grid gap-2 p-4 text-sm sm:grid-cols-[1.2fr_1fr_1.3fr] ${i % 2 ? "bg-zinc-50" : "bg-white"}`}>
                            <div className="font-semibold text-red-700">🔴 {msg}</div>
                            <div className="text-zinc-600">{why}</div>
                            <div className="flex gap-1.5 text-zinc-800">
                                <span>👉</span>
                                {fix}
                            </div>
                        </div>
                    ))}
                </div>
            </Card>

            <div className="flex items-center gap-4 rounded-3xl border border-blue-200 bg-blue-50 p-5">
                <LifeBuoy className="h-10 w-10 shrink-0 text-blue-600" />
                <div className="text-sm text-blue-900">
                    <b className="text-base">Need help?</b>
                    <br />
                    For a new account, a forgotten password or any question, contact the UTARCHAT admin.
                </div>
            </div>
        </div>
    );
}
