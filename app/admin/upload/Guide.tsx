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
    blue: { tile: "bg-utar-mist text-utar-blue", card: "border-utar-sky bg-utar-mist", text: "text-utar-navy" },
    green: { tile: "bg-emerald-100 text-emerald-700", card: "border-emerald-200 bg-emerald-50", text: "text-emerald-900" },
    amber: { tile: "bg-amber-100 text-amber-700", card: "border-amber-200 bg-amber-50", text: "text-amber-900" },
    red: { tile: "bg-red-50 text-utar-red", card: "border-red-200 bg-red-50", text: "text-red-900" },
    violet: { tile: "bg-sky-100 text-sky-700", card: "border-sky-200 bg-sky-50", text: "text-sky-900" },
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
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-utar-navy text-lg font-bold text-white ring-4 ring-red-100">{n}</span>
                <div>
                    <h2 className="text-2xl font-bold text-utar-navy">{title}</h2>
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

function Btn({ children }: { children: React.ReactNode }) {
    return <span className="inline-block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-utar-navy">{children}</span>;
}

/** A numbered marker, as drawn on the screenshots. */
function Mark({ children }: { children: React.ReactNode }) {
    return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-utar-red text-base font-bold text-white shadow-md ring-[3px] ring-white">{children}</span>
    );
}

/** A real screenshot of the uploader. Click to open it full size. */
function Shot({
    src,
    alt,
    w,
    h,
    caption,
    marks,
    tone,
    narrow,
}: {
    src: string;
    alt: string;
    w: number;
    h: number;
    caption?: string;
    marks?: [number, number, string][];
    tone?: "green" | "red";
    narrow?: boolean;
}) {
    const frame = tone === "green" ? "border-emerald-400" : tone === "red" ? "border-utar-red" : "border-slate-300";
    return (
        <figure className={narrow ? "mx-auto max-w-xl" : ""}>
            <a href={src} target="_blank" rel="noreferrer" title="Open full size" className={`relative block overflow-hidden rounded-xl border-2 bg-white shadow-lg ${frame}`}>
                <img src={src} alt={alt} width={w} height={h} loading="lazy" className="block h-auto w-full" />
                {marks?.map(([x, y, n]) => (
                    <span key={n} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                        <Mark>{n}</Mark>
                    </span>
                ))}
            </a>
            {caption && (
                <figcaption className={`mt-2 text-center text-base font-medium ${tone === "green" ? "text-emerald-800" : tone === "red" ? "text-utar-red" : "text-slate-600"}`}>{caption}</figcaption>
            )}
        </figure>
    );
}

function ShotStep({ n, title, text, children }: { n: number; title: string; text: React.ReactNode; children: React.ReactNode }) {
    return (
        <div>
            <div className="mb-4 flex gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-utar-blue text-xl font-bold text-white">{n}</span>
                <div className="space-y-2 text-base leading-relaxed text-slate-700">
                    <h3 className="text-xl font-bold text-utar-navy">{title}</h3>
                    {text}
                </div>
            </div>
            {children}
        </div>
    );
}

/** One question in step 1 and what each answer means. */
function OptionGroup({ q, rows }: { q: string; rows: string[][] }) {
    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="bg-utar-navy px-4 py-2 text-sm font-semibold text-white">{q}</div>
            <dl className="divide-y divide-slate-100">
                {rows.map(([a, d]) => (
                    <div key={a} className="grid grid-cols-[minmax(0,11rem)_1fr] gap-3 px-4 py-2 text-sm">
                        <dt className="font-semibold text-utar-blue">{a}</dt>
                        <dd className="text-slate-600">{d}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}

export default function UploadGuide() {
    return (
        <div className="space-y-6 text-slate-800">
            {/* cover */}
            <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-utar-navy via-utar-navy to-utar-blue p-7 text-white shadow sm:p-10">
                <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-utar-red via-utar-red to-utar-blue" />
                <div className="flex items-center gap-3">
                    <img src="/logo.jpeg" alt="UTARCHAT" className="h-12 w-12 rounded-full bg-white" />
                    <div className="text-sm font-semibold uppercase tracking-widest text-utar-sky">UTARCHAT · Staff guide</div>
                </div>
                <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Uploading your department&apos;s documents</h1>
                <p className="mt-3 max-w-3xl text-lg leading-relaxed text-blue-50">
                    UTARCHAT answers students and staff using the documents your department uploads. Clear, current documents mean correct answers.
                </p>
                <div className="mt-8 text-sm font-semibold uppercase tracking-wide text-utar-sky">The three rules</div>
                <div className="mt-3 grid gap-4 md:grid-cols-3">
                    {[
                        [FileCheck2, "1", "Upload the original file", "The real Word or PDF. Not a summary, scan or copy."],
                        [Split, "2", "One topic per document", "Bus charges and the bus schedule are two uploads."],
                        [Users, "3", "Say who it is for", "Students or staff? Which campus? From when?"],
                    ].map(([Icon, n, t, d]: any) => (
                        <div key={t} className="rounded-2xl bg-white p-5 text-slate-900 shadow">
                            <div className="flex items-center gap-3">
                                <Tile icon={Icon} tone="blue" />
                                <span className="text-4xl font-bold text-utar-red/25">{n}</span>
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
                    <a key={id} href={`#${id}`} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-base text-slate-700 shadow-sm hover:border-utar-blue hover:text-utar-blue">
                        <span className="mr-1.5 font-bold text-utar-red">{i + 1}</span>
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

                <h3 className="mb-4 mt-10 flex items-center gap-3 text-2xl font-bold text-utar-red">
                    <span className="rounded-lg bg-utar-red px-3 py-1 text-base font-bold uppercase tracking-wide text-white">Never</span> upload these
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
                                <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-utar-red text-white">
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
                                <span key={x} className="rounded-full border border-utar-sky bg-white px-3 py-1 text-sm font-medium text-utar-blue">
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
            <Section n={5} id="steps" title="How to upload, screen by screen" intro="These are real screens from the uploader, using FICT as the example.">
                <div className="space-y-10">
                    <ShotStep n={1} title="Sign in" text={<>
                        <p>Go to the uploader and sign in with your department&apos;s account. The username is your department&apos;s short name plus “chatbot”, e.g. <b>fictchatbot</b>, <b>dgskprchatbot</b> (DGS Kampar), <b>dgsslchatbot</b> (DGS Sungai Long).</p>
                        <p>The password comes from the UTARCHAT admin. Your department shares this one account, so <b>please keep the password as it is</b>. Forgotten it? Ask the UTARCHAT admin.</p>
                    </>}>
                        <Shot src="/guide/01-sign-in.png" alt="The sign-in page with the username fictchatbot" w={1792} h={792} />
                    </ShotStep>

                    <ShotStep n={2} title="Your documents page" text={<p>After signing in you see every document UTARCHAT uses for your department, newest first. The numbers on the picture show what each part does:</p>}>
                        <Shot src="/guide/02-my-documents.png" alt="The FICT documents page" w={2400} h={1140} marks={[
                            [75.7, 32, "1"],
                            [8.2, 77, "2"],
                            [43.5, 91.7, "3"],
                            [65.3, 67.2, "4"],
                            [80, 67.2, "5"],
                            [87.7, 67.2, "6"],
                        ]} />
                        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {[
                                ["Upload a document", "Add a new document. Start every upload here."],
                                ["Date and source", "When it was uploaded. “Uploaded” = with this uploader; “Old uploader” = before version history existed."],
                                ["Still current?", "Shown on documents older than 6 months. Check them."],
                                ["Upload newer version", "Replace this document with an updated file."],
                                ["History", "See every version and bring back an earlier one."],
                                ["Remove", "Stop UTARCHAT using a document that is no longer valid."],
                            ].map(([t, d], i) => (
                                <li key={t} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
                                    <Mark>{i + 1}</Mark>
                                    <div>
                                        <div className="text-base font-bold text-utar-navy">{t}</div>
                                        <div className="text-sm text-slate-600">{d}</div>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </ShotStep>

                    <ShotStep n={3} title="Describe the document" text={<p>Press <b>Upload a document</b>. The first screen asks three questions. Tap one answer for each. Add dates only if the document has them.</p>}>
                        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                            <Shot src="/guide/03-step1-options.png" alt="Step 1: all the choices" w={1344} h={1684} caption="All the choices" />
                            <div className="space-y-4">
                                <OptionGroup q="What kind of document is it?" rows={DOC_TYPES.map((t) => [t.label, `e.g. ${t.example}`])} />
                                <OptionGroup
                                    q="Who is it for?"
                                    rows={[
                                        ["Students", "Only students (e.g. FYP registration)."],
                                        ["Staff", "Only staff (e.g. staff claims)."],
                                        ["Students and staff", "Both use it (e.g. venue booking)."],
                                        ["Public / applicants", "Future students and visitors (e.g. entry requirements)."],
                                    ]}
                                />
                                <OptionGroup
                                    q="Which campus does it apply to?"
                                    rows={[
                                        ["Kampar campus", "Only Kampar."],
                                        ["Sungai Long campus", "Only Sungai Long."],
                                        ["Both campuses", "The same rule at both."],
                                    ]}
                                />
                                <OptionGroup
                                    q="Dates (optional)"
                                    rows={[
                                        ["Starts from", "The date the document takes effect, if stated."],
                                        ["Valid until", "The date it expires, if stated (e.g. a schedule for one trimester)."],
                                    ]}
                                />
                            </div>
                        </div>
                        <div className="mt-6">
                            <Shot src="/guide/04-step1-filled.png" alt="Step 1 filled in for a FICT procedure" w={1344} h={1728} caption="Example: a FICT procedure for students at Kampar, starting 1 October 2026" narrow />
                        </div>
                    </ShotStep>

                    <ShotStep n={4} title="Choose the file" text={<p>Press <b>Next</b>, then click the box (or drag your file onto it). The uploader reads the file straight away and shows you the text UTARCHAT will use. Give the document its official name and year.</p>}>
                        <div className="grid items-start gap-6 lg:grid-cols-2">
                            <Shot src="/guide/05-step2-file.png" alt="A readable Word file, shown in green" w={1344} h={1568} caption="Green: the file can be read. Check it is the right file, then press Next." tone="green" />
                            <Shot src="/guide/09-refused.png" alt="A file that cannot be used, shown in red" w={1344} h={1480} caption="Red: the file cannot be used. You cannot continue. See section 7." tone="red" />
                        </div>
                    </ShotStep>

                    <ShotStep n={5} title="Check and upload" text={<p>Check the summary at the top. Tick the three boxes, type your name (it goes into the document&apos;s history), and press <b>Upload now</b>.</p>}>
                        <Shot src="/guide/06-step3-confirm.png" alt="Step 3: summary, three ticks, your name, Upload now" w={1344} h={1452} narrow />
                    </ShotStep>

                    <ShotStep n={6} title="Done" text={<p>A green message confirms the document is live. It appears at the top of your list as <b>Live · version 1</b>. Shortly afterwards, ask UTARCHAT a question it answers to check.</p>}>
                        <Shot src="/guide/07-uploaded.png" alt="The green confirmation and the new document in the list" w={2400} h={940} />
                    </ShotStep>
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
                <div className="mt-6 grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="text-base leading-relaxed text-slate-700">
                        <h3 className="text-xl font-bold text-utar-navy">Version history</h3>
                        <p className="mt-2">
                            Press <b>History</b> on any document to see every version, when it was uploaded, by whom and what changed. Nothing is lost: press <b>Make live again</b> on an
                            earlier version to bring it back.
                        </p>
                    </div>
                    <Shot src="/guide/08-history.png" alt="Version history of the FICT procedure" w={896} h={600} />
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

            <div className="flex items-center gap-5 rounded-2xl border-2 border-utar-sky bg-utar-mist p-6">
                <Tile icon={LifeBuoy} tone="blue" big />
                <div>
                    <div className="text-xl font-bold text-utar-navy">Need help?</div>
                    <div className="text-base text-utar-navy">For a new account, a forgotten password or any question, contact the UTARCHAT admin.</div>
                </div>
            </div>
        </div>
    );
}
