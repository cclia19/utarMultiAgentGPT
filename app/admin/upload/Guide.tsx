import {
    AlertTriangle,
    ArrowDown,
    ArrowRight,
    BookOpen,
    Bot,
    CalendarClock,
    Camera,
    Check,
    CircleHelp,
    Copy,
    DollarSign,
    FileCheck2,
    FileText,
    FileX2,
    FormInput,
    History,
    LifeBuoy,
    ListOrdered,
    Lock,
    MessageSquare,
    Phone,
    RotateCcw,
    Ruler,
    ScanSearch,
    Split,
    Table2,
    Trash2,
    Upload,
    Users,
    X,
} from "lucide-react";
import { DOC_TYPES } from "@/lib/kb/uploadDetails";

/**
 * Staff guide to the UTARCHAT document uploader, for non-technical admin
 * staff: large text, one idea per card, coloured icons, key points enlarged.
 * Shown at /admin/upload/guide without sign-in, and linked from the uploader.
 */

type Tone = "blue" | "green" | "amber" | "red" | "violet" | "slate";
const TONE: Record<Tone, { tile: string; card: string; text: string }> = {
    blue: { tile: "bg-blue-100 text-blue-700", card: "border-blue-200 bg-blue-50", text: "text-blue-900" },
    green: { tile: "bg-emerald-100 text-emerald-700", card: "border-emerald-200 bg-emerald-50", text: "text-emerald-900" },
    amber: { tile: "bg-amber-100 text-amber-700", card: "border-amber-200 bg-amber-50", text: "text-amber-900" },
    red: { tile: "bg-red-100 text-red-700", card: "border-red-200 bg-red-50", text: "text-red-900" },
    violet: { tile: "bg-violet-100 text-violet-700", card: "border-violet-200 bg-violet-50", text: "text-violet-900" },
    slate: { tile: "bg-slate-100 text-slate-700", card: "border-slate-200 bg-white", text: "text-slate-900" },
};

function Tile({ icon: Icon, tone, big }: { icon: any; tone: Tone; big?: boolean }) {
    return (
        <span className={`inline-flex shrink-0 items-center justify-center rounded-xl ${TONE[tone].tile} ${big ? "h-14 w-14" : "h-11 w-11"}`}>
            <Icon className={big ? "h-7 w-7" : "h-5 w-5"} />
        </span>
    );
}

const TYPE_ICON: Record<string, any> = {
    procedure: ListOrdered,
    guideline: Ruler,
    form: FormInput,
    fees: DollarSign,
    schedule: CalendarClock,
    faq: CircleHelp,
    contacts: Phone,
    handbook: BookOpen,
};

const SECTIONS = [
    ["how", "How it works"],
    ["what", "What to upload"],
    ["files", "Which files work"],
    ["good", "A good document"],
    ["steps", "How to upload"],
    ["update", "Keeping it current"],
    ["refused", "If an upload is refused"],
] as const;

function Section({ n, id, title, intro, children }: { n: number; id: string; title: string; intro?: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white">{n}</span>
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
                    {intro && <p className="mt-1 text-base text-slate-600">{intro}</p>}
                </div>
            </div>
            {children}
        </section>
    );
}

/** The one thing to remember from a section, shown large. */
function KeyPoint({ tone = "blue", icon = AlertTriangle, children }: { tone?: Tone; icon?: any; children: React.ReactNode }) {
    return (
        <div className={`mt-6 flex items-center gap-4 rounded-2xl border-2 p-5 ${TONE[tone].card}`}>
            <Tile icon={icon} tone={tone} big />
            <p className={`text-lg font-semibold leading-snug sm:text-xl ${TONE[tone].text}`}>{children}</p>
        </div>
    );
}

/** A drawing of part of the upload page. */
function Screen({ children }: { children: React.ReactNode }) {
    return (
        <div className="rounded-xl border border-slate-300 bg-slate-50 shadow-inner">
            <div className="flex gap-1.5 border-b border-slate-200 px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            </div>
            <div className="space-y-2 p-4">{children}</div>
        </div>
    );
}
function Field({ label, value, on }: { label: string; value: string; on?: boolean }) {
    return (
        <div className={`rounded-lg border px-3 py-2 text-sm ${on ? "border-blue-500 bg-blue-50 ring-2 ring-blue-200" : "border-slate-200 bg-white"}`}>
            <div className="text-[11px] uppercase tracking-wide text-slate-400">{label}</div>
            <div className="font-medium text-slate-800">{value}</div>
        </div>
    );
}
function Btn({ children, primary }: { children: React.ReactNode; primary?: boolean }) {
    return <span className={`inline-block rounded-lg px-3 py-1.5 text-sm font-semibold ${primary ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700"}`}>{children}</span>;
}

function Step({ n, title, children, screen }: { n: number; title: string; children: React.ReactNode; screen: React.ReactNode }) {
    return (
        <div className="grid items-start gap-5 rounded-2xl border border-slate-200 p-5 md:grid-cols-[1fr_300px]">
            <div className="flex gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-xl font-bold text-white">{n}</span>
                <div className="space-y-2 text-base leading-relaxed text-slate-700">
                    <h3 className="text-xl font-bold text-slate-900">{title}</h3>
                    {children}
                </div>
            </div>
            <Screen>{screen}</Screen>
        </div>
    );
}

export default function UploadGuide() {
    return (
        <div className="space-y-6 text-slate-800">
            {/* cover */}
            <header className="rounded-2xl bg-gradient-to-br from-slate-900 to-blue-900 p-7 text-white shadow sm:p-10">
                <div className="text-sm font-semibold uppercase tracking-widest text-blue-200">UTARCHAT · Staff guide</div>
                <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Uploading your department&apos;s documents</h1>
                <p className="mt-3 max-w-3xl text-lg leading-relaxed text-blue-100">
                    UTARCHAT answers students and staff using the documents your department uploads. Clear, current documents mean correct answers.
                </p>
                <div className="mt-8 text-sm font-semibold uppercase tracking-wide text-blue-200">The three rules</div>
                <div className="mt-3 grid gap-4 md:grid-cols-3">
                    {[
                        [FileCheck2, "1", "Upload the original file", "The real Word or PDF. Not a summary, scan or copy."],
                        [Split, "2", "One topic per document", "Bus charges and the bus schedule are two uploads."],
                        [Users, "3", "Say who it is for", "Students or staff? Which campus? From when?"],
                    ].map(([Icon, n, t, d]: any) => (
                        <div key={t} className="rounded-2xl bg-white p-5 text-slate-900 shadow">
                            <div className="flex items-center gap-3">
                                <Tile icon={Icon} tone="blue" />
                                <span className="text-4xl font-bold text-slate-200">{n}</span>
                            </div>
                            <div className="mt-3 text-xl font-bold">{t}</div>
                            <div className="mt-1 text-base text-slate-600">{d}</div>
                        </div>
                    ))}
                </div>
            </header>

            {/* contents */}
            <nav className="flex flex-wrap gap-2">
                {SECTIONS.map(([id, label], i) => (
                    <a key={id} href={`#${id}`} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-base text-slate-700 shadow-sm hover:border-blue-400 hover:text-blue-700">
                        <span className="mr-1.5 font-bold text-slate-400">{i + 1}</span>
                        {label}
                    </a>
                ))}
            </nav>

            {/* 1 */}
            <Section n={1} id="how" title="How it works">
                <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
                    {[
                        [Upload, "blue", "You upload", "the official Word or PDF file"],
                        [ScanSearch, "violet", "UTARCHAT checks it", "that the text can be read, then stores it"],
                        [MessageSquare, "amber", "A student asks", "“How do I book the UTAR bus?”"],
                        [Bot, "green", "UTARCHAT answers", "from your document, with your form numbers and contacts"],
                    ].flatMap(([Icon, tone, t, d]: any, i) => [
                        <div key={t} className={`rounded-2xl border-2 p-5 text-center ${TONE[tone as Tone].card}`}>
                            <Tile icon={Icon} tone={tone} big />
                            <div className="mt-3 text-lg font-bold text-slate-900">{t}</div>
                            <div className="mt-1 text-sm text-slate-600">{d}</div>
                        </div>,
                        i < 3 ? (
                            <div key={`a${i}`} className="flex justify-center text-slate-300">
                                <ArrowRight className="hidden h-7 w-7 md:block" />
                                <ArrowDown className="h-7 w-7 md:hidden" />
                            </div>
                        ) : null,
                    ])}
                </div>
                <KeyPoint tone="amber">
                    UTARCHAT only knows what is written in your document. If the form number, fee or phone number is not in the file, it cannot tell students.
                </KeyPoint>
            </Section>

            {/* 2 */}
            <Section n={2} id="what" title="What to upload" intro="When you upload, you choose one of these types.">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {DOC_TYPES.map((t) => (
                        <div key={t.id} className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-5">
                            <Tile icon={TYPE_ICON[t.id] ?? FileText} tone="green" />
                            <div className="mt-3 text-lg font-bold text-slate-900">{t.label}</div>
                            <div className="mt-1 text-sm text-slate-600">e.g. {t.example}</div>
                        </div>
                    ))}
                </div>

                <h3 className="mb-4 mt-10 flex items-center gap-3 text-2xl font-bold text-red-700">
                    <span className="rounded-lg bg-red-600 px-3 py-1 text-base font-bold uppercase tracking-wide text-white">Never</span> upload these
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                        [Bot, "AI-written summaries", "Upload the original document itself."],
                        [Camera, "Scans or photos", "The text in a picture cannot be read."],
                        [Copy, "Text copied from another system", "It arrives full of codes and cannot be read."],
                        [Lock, "Personal data", "Name lists, IC or student ID numbers, results."],
                        [FileX2, "Drafts, minutes, memos", "Only approved documents."],
                        [History, "Out-of-date versions", "Upload the newer version instead (section 6)."],
                    ].map(([Icon, t, d]: any) => (
                        <div key={t} className="flex gap-4 rounded-2xl border-2 border-red-200 bg-red-50/60 p-5">
                            <div className="relative self-start">
                                <Tile icon={Icon} tone="red" />
                                <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-red-600 text-white">
                                    <X className="h-3.5 w-3.5" />
                                </span>
                            </div>
                            <div>
                                <div className="text-lg font-bold text-slate-900">{t}</div>
                                <div className="text-base text-slate-600">{d}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </Section>

            {/* 3 */}
            <Section n={3} id="files" title="Which files work">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                        ["Word (.docx)", "Best", true, "Tables stay row by row. Pictures are not read, so put important information in words."],
                        ["PDF", "Yes", true, "Saved from Word, not scanned. Up to 4 MB."],
                        ["Text or web page", "Yes", true, ".txt, .md, .html"],
                        ["Excel, PowerPoint, images", "No", false, "Save as PDF first: File → Save As → PDF."],
                    ].map(([name, verdict, ok, note]: any) => (
                        <div key={name} className={`rounded-2xl border-2 p-5 ${ok ? "border-emerald-300 bg-emerald-50" : "border-red-300 bg-red-50"}`}>
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold text-white ${ok ? "bg-emerald-600" : "bg-red-600"}`}>
                                {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                                {verdict}
                            </span>
                            <div className="mt-3 text-xl font-bold text-slate-900">{name}</div>
                            <div className="mt-1 text-base text-slate-600">{note}</div>
                        </div>
                    ))}
                </div>
                <KeyPoint tone="blue" icon={ScanSearch}>
                    Quick check for a PDF: open it and try to highlight a sentence with your mouse. If you can&apos;t, it is a scan. Upload the Word file instead.
                </KeyPoint>
            </Section>

            {/* 4 */}
            <Section n={4} id="good" title="What a good document looks like">
                <div className="grid gap-4 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                        <Tile icon={Split} tone="blue" />
                        <div className="mt-3 text-lg font-bold">One topic per document</div>
                        <div className="my-4 flex items-center justify-center gap-3 text-center text-sm">
                            <div className="rounded-lg border-2 border-red-300 bg-white px-3 py-4 font-medium">
                                Bus:
                                <br />
                                everything
                            </div>
                            <ArrowRight className="h-5 w-5 text-slate-400" />
                            <div className="space-y-1.5">
                                <div className="rounded-lg border-2 border-emerald-300 bg-white px-3 py-1.5 font-medium">Bus Rental Charges</div>
                                <div className="rounded-lg border-2 border-emerald-300 bg-white px-3 py-1.5 font-medium">Bus Schedule</div>
                            </div>
                        </div>
                        <p className="text-base text-slate-600">A question about charges then gets the charges, not the timetable.</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                        <Tile icon={Users} tone="blue" />
                        <div className="mt-3 text-lg font-bold">Say who it applies to</div>
                        <div className="my-4 flex flex-wrap gap-2">
                            {["Students", "Staff", "Kampar", "Sungai Long", "Undergraduate", "Postgraduate", "Foundation"].map((x) => (
                                <span key={x} className="rounded-full border border-blue-200 bg-white px-3 py-1 text-sm font-medium text-blue-800">
                                    {x}
                                </span>
                            ))}
                        </div>
                        <p className="text-base text-slate-600">The upload form asks, and UTARCHAT repeats it in answers, so a Kampar rule is not applied at Sungai Long.</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                        <Tile icon={Table2} tone="blue" />
                        <div className="mt-3 text-lg font-bold">Include the details people ask for</div>
                        <ul className="my-4 grid grid-cols-2 gap-1.5 text-sm font-medium text-slate-700">
                            {["Numbered steps", "Form numbers", "Fees", "Deadlines", "Office location", "Phone and email"].map((x) => (
                                <li key={x} className="flex items-center gap-1.5">
                                    <Check className="h-4 w-4 text-emerald-600" />
                                    {x}
                                </li>
                            ))}
                        </ul>
                        <p className="text-base text-slate-600">Use real tables, not pictures of tables.</p>
                    </div>
                </div>

                <div className="mt-8 grid gap-6 md:grid-cols-2">
                    {[
                        {
                            ok: false,
                            label: "Hard to answer from",
                            lines: [<b key="t">Notice 3 (final) v2</b>, "Please refer to the attached form.", <span key="p" className="inline-block rounded border border-dashed border-slate-300 px-3 py-3 font-sans text-sm text-slate-400">[picture of a fee table]</span>],
                            why: "Unclear title, the steps are in another file, and the fees are a picture.",
                        },
                        {
                            ok: true,
                            label: "Easy to answer from",
                            lines: [<b key="t">Procedure for Booking of UTAR Vehicle (2026)</b>, "1. Fill in form FM-DGS-100 and submit it to the DGS office…", "Contact: DGS Kampar office: phone, email, office hours"],
                            why: "Official title and year, numbered steps with the form number, and who to contact.",
                        },
                    ].map((ex) => (
                        <div key={ex.label} className={`relative rounded-2xl border-2 p-5 pt-7 ${ex.ok ? "border-emerald-300 bg-emerald-50/50" : "border-red-300 bg-red-50/50"}`}>
                            <span className={`absolute -top-4 left-5 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold text-white ${ex.ok ? "bg-emerald-600" : "bg-red-600"}`}>
                                {ex.ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                                {ex.label}
                            </span>
                            <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 font-serif text-base text-slate-700 shadow-sm">
                                {ex.lines.map((l, i) => (
                                    <div key={i}>{l}</div>
                                ))}
                            </div>
                            <p className={`mt-3 text-base font-medium ${ex.ok ? "text-emerald-800" : "text-red-800"}`}>{ex.why}</p>
                        </div>
                    ))}
                </div>
            </Section>

            {/* 5 */}
            <Section n={5} id="steps" title="How to upload" intro="The pictures on the right show where to click.">
                <div className="space-y-4">
                    <Step
                        n={1}
                        title="Sign in"
                        screen={
                            <>
                                <Field label="Username" value="dgskprchatbot" on />
                                <Field label="Password" value="••••••••••" />
                                <div className="text-right">
                                    <Btn primary>Sign in</Btn>
                                </div>
                            </>
                        }
                    >
                        <p>
                            Your username is your department&apos;s short name plus “chatbot”, e.g. <b>dgskprchatbot</b> (DGS Kampar), <b>dgsslchatbot</b> (DGS Sungai Long),{" "}
                            <b>fictchatbot</b> (FICT).
                        </p>
                        <p>The UTARCHAT admin gives you the password. Your whole department shares this one account, so please keep the password as it is. Forgotten it? Ask the UTARCHAT admin.</p>
                    </Step>
                    <Step
                        n={2}
                        title="Describe the document"
                        screen={
                            <>
                                <Field label="Document type" value="Procedure / how-to" on />
                                <Field label="Who is it for" value="Students and staff" on />
                                <Field label="Campus" value="Kampar campus" on />
                            </>
                        }
                    >
                        <p>Press “Upload a document”. Choose the type, who it is for and the campus. Add start and end dates if the document has them.</p>
                    </Step>
                    <Step
                        n={3}
                        title="Choose the file"
                        screen={
                            <>
                                <Field label="File" value="UTAR-Bus-Booking.docx" on />
                                <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">✓ Readable · 4,210 characters</div>
                                <Field label="Title" value="Procedure for Booking of UTAR Bus (2026)" on />
                            </>
                        }
                    >
                        <p>
                            The page checks the file straight away. <b>Green</b> means it can be read: glance at the text to make sure it is the right file. <b>Red</b> means it
                            cannot be used (see section 7).
                        </p>
                        <p>Give it the document&apos;s official name and year.</p>
                    </Step>
                    <Step
                        n={4}
                        title="Confirm and upload"
                        screen={
                            <>
                                <div className="text-sm text-slate-700">☑ Official document</div>
                                <div className="text-sm text-slate-700">☑ Current version</div>
                                <div className="text-sm text-slate-700">☑ No personal data</div>
                                <div className="text-right">
                                    <Btn primary>Upload now</Btn>
                                </div>
                            </>
                        }
                    >
                        <p>Tick the three boxes, enter your name, and press “Upload now”. Keep the page open until the green message appears.</p>
                    </Step>
                    <Step
                        n={5}
                        title="Check it in UTARCHAT"
                        screen={
                            <>
                                <div className="ml-auto w-fit rounded-2xl rounded-br-sm bg-blue-600 px-3 py-1.5 text-sm text-white">How do I book the UTAR bus?</div>
                                <div className="w-fit rounded-2xl rounded-bl-sm bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm">Fill in the booking form and…</div>
                            </>
                        }
                    >
                        <p>A little later, ask UTARCHAT a question your document answers. If the answer is missing something, check it is written in the document and upload a newer version.</p>
                    </Step>
                </div>
            </Section>

            {/* 6 */}
            <Section n={6} id="update" title="Keeping it current" intro="Your page lists every document UTARCHAT uses for your department, with its date. Find your situation:">
                <div className="grid gap-4 md:grid-cols-2">
                    {[
                        [Upload, "blue", "The document has changed", "Upload newer version", "The new version is used at once. The old one is kept in History."],
                        [RotateCcw, "violet", "I uploaded a mistake", "History → Make live again", "Brings back any earlier version."],
                        [Trash2, "red", "It is no longer valid", "Remove", "UTARCHAT stops using it. You can bring it back from History."],
                        [History, "slate", "It is marked “Old uploader”", "Upload newer version", "It was uploaded before version history existed. From now on it is tracked."],
                    ].map(([Icon, tone, situation, button, result]: any) => (
                        <div key={situation} className="flex gap-4 rounded-2xl border border-slate-200 p-5">
                            <Tile icon={Icon} tone={tone} big />
                            <div>
                                <div className="text-sm font-semibold uppercase tracking-wide text-slate-400">If</div>
                                <div className="text-lg font-bold text-slate-900">{situation}</div>
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                                    press <Btn>{button}</Btn>
                                </div>
                                <p className="mt-2 text-base text-slate-600">{result}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <KeyPoint tone="amber" icon={CalendarClock}>
                    At the start of every trimester, look through your documents. Schedules, fees and deadlines change most often.
                </KeyPoint>
            </Section>

            {/* 7 */}
            <Section n={7} id="refused" title="If an upload is refused" intro="The red message tells you why. Here is what to do.">
                <div className="space-y-3">
                    {[
                        ["Almost no text could be read", "It is a scan or a picture.", "Upload the original Word file, or a PDF saved from Word."],
                        ["Full of escape codes / lines wrapped in quotes", "The text was saved by a computer program.", "Upload the original document."],
                        ["Broken characters", "The file was saved with the wrong settings.", "Save it again as Word or PDF and upload that."],
                        ["Letters split apart (U T A R)", "The PDF was made in an unusual way.", "Save the PDF again from Word, or upload the Word file."],
                        ["PDF is larger than 4 MB", "The file is too big.", "Upload the Word file instead, or split the PDF."],
                    ].map(([msg, why, fix]) => (
                        <div key={msg} className="grid items-center gap-3 rounded-2xl border border-slate-200 p-4 md:grid-cols-[1.1fr_1fr_auto_1.3fr]">
                            <div className="flex items-center gap-3">
                                <Tile icon={AlertTriangle} tone="red" />
                                <span className="text-base font-bold text-red-800">“{msg}”</span>
                            </div>
                            <div className="text-base text-slate-600">{why}</div>
                            <ArrowRight className="hidden h-5 w-5 text-slate-300 md:block" />
                            <div className="rounded-xl bg-emerald-50 px-4 py-2 text-base font-medium text-emerald-900">{fix}</div>
                        </div>
                    ))}
                </div>
            </Section>

            <div className="flex items-center gap-5 rounded-2xl border-2 border-blue-200 bg-blue-50 p-6">
                <Tile icon={LifeBuoy} tone="blue" big />
                <div>
                    <div className="text-xl font-bold text-blue-900">Need help?</div>
                    <div className="text-base text-blue-900">For a new account, a forgotten password or any question, contact the UTARCHAT admin.</div>
                </div>
            </div>
        </div>
    );
}
