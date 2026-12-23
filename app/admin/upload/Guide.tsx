import Link from "next/link";
import { Source_Serif_4 } from "next/font/google";
import {
    ArrowRight,
    BookOpen,
    CalendarClock,
    Check,
    CircleHelp,
    DollarSign,
    FileText,
    FormInput,
    ListOrdered,
    Phone,
    Ruler,
    X,
} from "lucide-react";
import GuideTabs from "./GuideTabs";
import { DOC_TYPES } from "@/lib/kb/uploadDetails";

/**
 * Staff guide to the UTARCHAT document uploader, for non-technical admin
 * staff. The steps with real screens come first; what to upload comes after.
 * White and UTAR navy, hairlines instead of tinted boxes, red only for step
 * markers and "do not". Shown at /admin/upload/guide without sign-in.
 */

const serif = Source_Serif_4({ subsets: ["latin"], weight: ["600"], display: "swap" });
const UPLOADER = "/upload";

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
    ["steps", "How to upload"],
    ["what", "What to upload"],
    ["update", "Keeping it current"],
    ["refused", "If a file is refused"],
] as const;

/** A document icon with its file type on the band, in the colour staff know it by. */
const FILE_COLOUR: Record<string, string> = { DOCX: "#1F5BB5", PDF: "#C8202B", TXT: "#5B6479", HTML: "#B4531A", XLSX: "#1D7044", PPTX: "#C2461F", JPG: "#6B4FA0" };
function FileIcon({ type, className = "h-16" }: { type: string; className?: string }) {
    const c = FILE_COLOUR[type] ?? "#5B6479";
    return (
        <svg viewBox="0 0 56 68" className={`w-auto shrink-0 ${className}`} role="img" aria-label={`${type} file`}>
            <path d="M8 1.5h28.5L50.5 15.5V62a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 62V6A4.5 4.5 0 0 1 8 1.5Z" fill="#fff" stroke="#C9D0DE" strokeWidth="1.5" />
            <path d="M36.5 1.5V11a4.5 4.5 0 0 0 4.5 4.5h9.5Z" fill="#E6EAF2" stroke="#C9D0DE" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M11 23h26M11 29.5h32" stroke="#D5DBE7" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="0" y="38" width="46" height="19" rx="3.5" fill={c} />
            <text x="23" y="52" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" fontFamily="ui-sans-serif, system-ui, sans-serif" letterSpacing=".3">
                {type}
            </text>
        </svg>
    );
}

function UploaderButton({ light, big }: { light?: boolean; big?: boolean }) {
    return (
        <Link
            href={UPLOADER}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${big ? "px-6 py-3.5 text-lg" : "px-4 py-2.5 text-base"} ${
                light ? "bg-white text-utar-navy hover:bg-utar-sky focus-visible:outline-white" : "bg-utar-blue text-white hover:bg-utar-navy focus-visible:outline-utar-blue"
            }`}
        >
            Go to the uploader <ArrowRight className="h-5 w-5" />
        </Link>
    );
}

function Section({ id, title, intro, shaded, children }: { id: string; title: string; intro?: string; shaded?: boolean; children: React.ReactNode }) {
    return (
        <section id={id} className={`scroll-mt-16 border-t sm:scroll-mt-28 border-slate-200 ${shaded ? "bg-[#F6F8FC]" : "bg-white"}`}>
            <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
                <h2 className={`${serif.className} text-3xl leading-tight text-utar-navy sm:text-[2.5rem]`}>
                    {title}
                </h2>
                {intro && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-600">{intro}</p>}
                <div className="mt-10">{children}</div>
            </div>
        </section>
    );
}

function SubHead({ children }: { children: React.ReactNode }) {
    return <h3 className="text-2xl font-bold tracking-tight text-utar-navy">{children}</h3>;
}

/** The one thing to remember from a section. */
function KeyPoint({ children }: { children: React.ReactNode }) {
    return <p className="mt-12 rounded-xl bg-utar-navy px-6 py-6 text-lg font-medium leading-relaxed text-white sm:px-8 sm:text-xl">{children}</p>;
}

function Btn({ children }: { children: React.ReactNode }) {
    return <span className="inline-block rounded-md border border-slate-300 bg-white px-2.5 py-1 text-base font-semibold text-utar-navy shadow-sm">{children}</span>;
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
    const frame = tone === "green" ? "border-emerald-500" : tone === "red" ? "border-utar-red" : "border-slate-300";
    return (
        <figure className={narrow ? "mx-auto max-w-xl" : ""}>
            <a href={src} target="_blank" rel="noreferrer" title="Open full size" className={`relative block overflow-hidden rounded-xl border bg-white shadow-[0_18px_40px_-18px_rgba(27,26,71,0.35)] ${frame}`}>
                <img src={src} alt={alt} width={w} height={h} loading="lazy" className="block h-auto w-full" />
                {marks?.map(([x, y, n]) => (
                    <span key={n} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                        <Mark>{n}</Mark>
                    </span>
                ))}
            </a>
            {caption && (
                <figcaption className={`mt-4 text-base font-medium ${tone === "green" ? "text-emerald-800" : tone === "red" ? "text-utar-red" : "text-slate-600"}`}>{caption}</figcaption>
            )}
        </figure>
    );
}

function ShotStep({ n, title, text, children }: { n: number; title: string; text: React.ReactNode; children: React.ReactNode }) {
    return (
        <li id={`step-${n}`} className="scroll-mt-24 border-t border-slate-200 pt-10 first:border-0 first:pt-0">
            <div className="mb-7 flex gap-5">
                <span className={`${serif.className} w-9 shrink-0 text-[2.75rem] leading-none text-utar-red`}>{n}</span>
                <div className="max-w-3xl space-y-3 text-lg leading-relaxed text-slate-700">
                    <h3 className="text-2xl font-bold tracking-tight text-utar-navy">{title}</h3>
                    {text}
                </div>
            </div>
            {children}
        </li>
    );
}

/** One question in step 3 and what each answer means. */
function OptionGroup({ q, rows }: { q: string; rows: string[][] }) {
    return (
        <div>
            <h4 className="border-b-2 border-utar-navy pb-2 text-lg font-bold text-utar-navy">{q}</h4>
            <dl className="divide-y divide-slate-200">
                {rows.map(([a, d]) => (
                    <div key={a} className="grid gap-x-4 py-2.5 text-base sm:grid-cols-[minmax(0,12rem)_1fr]">
                        <dt className="font-semibold text-slate-900">{a}</dt>
                        <dd className="text-slate-600">{d}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}

export default function UploadGuide() {
    return (
        <div className="text-slate-800">
            {/* always in reach: the uploader button (and, on wider screens, the menu) */}
            <div className="sticky top-0 z-30 h-16 bg-utar-navy text-white">
                <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
                    <a href="#top" className="flex min-w-0 items-center gap-3">
                        <img src="/logo.jpeg" alt="" className="h-9 w-9 shrink-0 rounded-full bg-white" />
                        <span className="truncate text-base font-semibold">
                            <span className="hidden sm:inline">UTARCHAT upload guide</span>
                            <span className="sm:hidden">Guide</span>
                        </span>
                    </a>
                    <UploaderButton light />
                </div>
            </div>
            <GuideTabs sections={SECTIONS} />

            {/* cover */}
            <header id="top" className="bg-utar-navy text-white">
                <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-16 md:grid-cols-[minmax(0,1fr)_auto]">
                    <div>
                        <h1 className={`${serif.className} max-w-2xl text-balance text-4xl leading-[1.1] sm:text-[3.25rem]`}>Upload your department&apos;s documents</h1>
                        <p className="mt-5 max-w-xl text-xl leading-relaxed text-blue-100">
                            UTARCHAT answers students and staff from the documents your department uploads. Follow the six steps below, with a picture of every screen.
                        </p>
                    </div>
                    <div aria-hidden className="hidden items-end gap-1 pr-4 md:flex">
                        <FileIcon type="DOCX" className="h-44 -rotate-6 drop-shadow-2xl" />
                        <FileIcon type="PDF" className="-ml-8 h-52 rotate-3 drop-shadow-2xl" />
                    </div>
                </div>
            </header>

            {/* 1 */}
            <Section id="steps" title="How to upload, step by step" intro="These are real screens from the uploader, with FICT as the example. Click a picture to enlarge it.">
                <ol className="space-y-16">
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
                        <ol className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                            {[
                                ["Upload a document", "Add a new document. Start every upload here."],
                                ["Date and source", "When it was uploaded. “Uploaded” = with this uploader; “Old uploader” = before version history existed."],
                                ["Still current?", "Shown on documents older than 6 months. Check them."],
                                ["Upload newer version", "Replace this document with an updated file."],
                                ["History", "See every version and bring back an earlier one."],
                                ["Remove", "Stop UTARCHAT using a document that is no longer valid."],
                            ].map(([t, d], i) => (
                                <li key={t} className="flex gap-3.5">
                                    <Mark>{i + 1}</Mark>
                                    <div>
                                        <div className="text-lg font-bold text-utar-navy">{t}</div>
                                        <div className="text-base text-slate-600">{d}</div>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </ShotStep>

                    <ShotStep n={3} title="Describe the document" text={<p>Press <b>Upload a document</b>. The first screen asks three questions. Tap one answer for each. Add dates only if the document has them.</p>}>
                        <div className="grid items-start gap-10 lg:grid-cols-2">
                            <Shot src="/guide/03-step1-options.png" alt="Step 1: all the choices" w={1344} h={1684} caption="All the choices" />
                            <div className="space-y-8">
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
                        <div className="mt-10">
                            <Shot src="/guide/04-step1-filled.png" alt="Step 1 filled in for a FICT procedure" w={1344} h={1728} caption="Example: a FICT procedure for students at Kampar, starting 1 October 2026" narrow />
                        </div>
                    </ShotStep>

                    <ShotStep n={4} title="Choose the file" text={<p>Press <b>Next</b>, then click the box (or drag your file onto it). The uploader reads the file straight away and shows you the text UTARCHAT will use. Give the document its official name and year.</p>}>
                        <div className="grid items-start gap-10 lg:grid-cols-2">
                            <Shot src="/guide/05-step2-file.png" alt="A readable Word file, shown in green" w={1344} h={1568} caption="Green: the file can be read. Check it is the right file, then press Next." tone="green" />
                            <Shot src="/guide/09-refused.png" alt="A file that cannot be used, shown in red" w={1344} h={1480} caption="Red: the file cannot be used. You cannot continue. See “If a file is refused” below." tone="red" />
                        </div>
                    </ShotStep>

                    <ShotStep n={5} title="Check and upload" text={<p>Check the summary at the top. Tick the three boxes, type your name (it goes into the document&apos;s history), and press <b>Upload now</b>.</p>}>
                        <Shot src="/guide/06-step3-confirm.png" alt="Step 3: summary, three ticks, your name, Upload now" w={1344} h={1452} narrow />
                    </ShotStep>

                    <ShotStep n={6} title="Done" text={<p>A green message confirms the document is live. It appears at the top of your list as <b>Live · version 1</b>. Shortly afterwards, ask UTARCHAT a question it answers to check.</p>}>
                        <Shot src="/guide/07-uploaded.png" alt="The green confirmation and the new document in the list" w={2400} h={940} />
                    </ShotStep>
                </ol>
            </Section>

            {/* 2 */}
            <Section id="what" title="What to upload, and what not to" shaded intro="UTARCHAT only knows what is written in your document. If a fee, form number or phone number is not in the file, it cannot tell students.">
                <SubHead>Files you can use</SubHead>
                <div className="mt-6 grid overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-2 lg:grid-cols-4">
                    {[
                        [["DOCX"], "Word", "Best choice", true, "Tables stay row by row. Pictures are not read, so put important information in words."],
                        [["PDF"], "PDF", "Accepted", true, "Saved from Word, not scanned. Up to 4 MB."],
                        [["TXT", "HTML"], "Text or web page", "Accepted", true, "Files ending in .txt, .md or .html."],
                        [["XLSX", "PPTX", "JPG"], "Excel, PowerPoint, images", "Not accepted", false, "Excel and PowerPoint: save as PDF first (File, Save As, PDF). Images: type the information into Word."],
                    ].map(([types, name, verdict, ok, note]: any) => (
                        <div key={name} className="border-b border-slate-200 p-6 last:border-b-0 sm:border-r lg:border-b-0 lg:last:border-r-0">
                            <div className={`flex h-20 items-end gap-2 ${ok ? "" : "opacity-60 grayscale-[35%]"}`}>
                                {types.map((t: string) => (
                                    <FileIcon key={t} type={t} className={types.length > 2 ? "h-14" : types.length > 1 ? "h-16" : "h-20"} />
                                ))}
                            </div>
                            <div className="mt-5 text-xl font-bold text-utar-navy">{name}</div>
                            <div className={`mt-1 flex items-center gap-1.5 text-base font-semibold ${ok ? "text-emerald-700" : "text-utar-red"}`}>
                                {ok ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
                                {verdict}
                            </div>
                            <p className="mt-2 text-base leading-relaxed text-slate-600">{note}</p>
                        </div>
                    ))}
                </div>
                <p className="mt-5 max-w-3xl text-lg leading-relaxed text-slate-700">
                    <b className="text-utar-navy">Not sure if a PDF is a scan?</b>{" "}
                    Open it and try to highlight a sentence with your mouse. If you can&apos;t, it is a scan. Upload the Word file instead.
                </p>

                <div className="mt-16 grid gap-12 lg:grid-cols-2 lg:gap-16">
                    <div>
                        <SubHead>
                            <span className="flex items-center gap-3">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-white"><Check className="h-5 w-5" /></span>
                                Upload these
                            </span>
                        </SubHead>
                        <ul className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
                            {DOC_TYPES.map((t) => {
                                const Icon = TYPE_ICON[t.id] ?? FileText;
                                return (
                                    <li key={t.id} className="flex gap-4 py-3.5">
                                        <Icon className="mt-0.5 h-6 w-6 shrink-0 text-utar-blue" strokeWidth={1.75} />
                                        <div>
                                            <div className="text-lg font-semibold text-slate-900">{t.label}</div>
                                            <div className="text-base text-slate-600">For example: {t.example}</div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                    <div>
                        <SubHead>
                            <span className="flex items-center gap-3">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-utar-red text-white"><X className="h-5 w-5" /></span>
                                Do not upload these
                            </span>
                        </SubHead>
                        <ul className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
                            {[
                                ["Personal data", "Name lists, IC or student ID numbers, results."],
                                ["Drafts, minutes and memos", "Upload only approved documents."],
                                ["Out-of-date versions", "Upload the newer version instead."],
                                ["Scans or photos", "The text in a picture cannot be read."],
                                ["AI-written summaries", "Upload the original document itself."],
                                ["Text copied from another system", "It arrives full of codes and cannot be read."],
                            ].map(([t, d]) => (
                                <li key={t} className="flex gap-4 py-3.5">
                                    <X className="mt-0.5 h-6 w-6 shrink-0 text-utar-red" />
                                    <div>
                                        <div className="text-lg font-semibold text-slate-900">{t}</div>
                                        <div className="text-base text-slate-600">{d}</div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="mt-16">
                    <SubHead>What a good document looks like</SubHead>
                    <div className="mt-8 grid gap-10 md:grid-cols-2">
                        {[
                            {
                                ok: false,
                                label: "Hard to answer from",
                                lines: [<b key="t">Notice 3 (final) v2</b>, "Please refer to the attached form.", <span key="p" className="block rounded border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-center font-sans text-base text-slate-500">Picture of a fee table</span>],
                                why: "The title is unclear, the steps are in another file, and the fees are a picture.",
                            },
                            {
                                ok: true,
                                label: "Easy to answer from",
                                lines: [<b key="t">Procedure for Booking of UTAR Vehicle (2026)</b>, "1. Fill in form FM-DGS-100 and submit it to the DGS office.", "Contact: DGS Kampar office, with phone, email and office hours."],
                                why: "Official title and year, numbered steps with the form number, and who to contact.",
                            },
                        ].map((ex) => (
                            <figure key={ex.label} className="flex flex-col">
                                <div className="flex-1 space-y-4 rounded-sm border border-slate-200 bg-white px-7 py-8 font-serif text-lg leading-relaxed text-slate-800 shadow-[0_14px_30px_-16px_rgba(27,26,71,0.35)]">
                                    {ex.lines.map((l, i) => (
                                        <div key={i}>{l}</div>
                                    ))}
                                </div>
                                <figcaption className="mt-4 flex gap-3">
                                    {ex.ok ? <Check className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" /> : <X className="mt-0.5 h-6 w-6 shrink-0 text-utar-red" />}
                                    <span className="text-base text-slate-600">
                                        <b className="block text-lg text-slate-900">{ex.label}</b>
                                        {ex.why}
                                    </span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                    <dl className="mt-12 grid gap-8 md:grid-cols-3">
                        {[
                            ["One topic per document", "Upload “Bus Rental Charges” and “Bus Schedule” separately. A question about charges then gets the charges, not the timetable."],
                            ["Say who it applies to", "Students or staff, which campus, which level. UTARCHAT repeats this in its answers, so a Kampar rule is not applied at Sungai Long."],
                            ["Include what people ask for", "Numbered steps, form numbers, fees, deadlines, office location, phone and email. Use real tables, not pictures of tables."],
                        ].map(([t, d]) => (
                            <div key={t} className="border-t-2 border-utar-navy pt-4">
                                <dt className="text-lg font-bold text-utar-navy">{t}</dt>
                                <dd className="mt-1.5 text-base leading-relaxed text-slate-600">{d}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </Section>

            {/* 3 */}
            <Section id="update" title="Keeping it current" intro="Your page lists every document UTARCHAT uses for your department, with its date. Find your situation:">
                <dl className="divide-y divide-slate-200 border-y border-slate-200">
                    {[
                        ["The document has changed", "Upload newer version", "The new version is used at once. The old one is kept in History."],
                        ["I uploaded a mistake", "History, then Make live again", "Brings back any earlier version."],
                        ["It is no longer valid", "Remove", "UTARCHAT stops using it. You can bring it back from History."],
                        ["It is marked “Old uploader”", "Upload newer version", "It was uploaded before version history existed. From now on it is tracked."],
                    ].map(([situation, button, result]) => (
                        <div key={situation} className="grid items-center gap-x-8 gap-y-2 py-5 md:grid-cols-[1fr_1fr_1.3fr]">
                            <dt className="text-lg font-bold text-utar-navy">{situation}</dt>
                            <dd className="text-base text-slate-600">
                                Press <Btn>{button}</Btn>
                            </dd>
                            <dd className="text-base leading-relaxed text-slate-600">{result}</dd>
                        </div>
                    ))}
                </dl>
                <div className="mt-14 grid items-center gap-10 md:grid-cols-2">
                    <div>
                        <SubHead>Version history</SubHead>
                        <p className="mt-3 text-lg leading-relaxed text-slate-700">
                            Press <b>History</b> on any document to see every version, when it was uploaded, by whom and what changed. Nothing is lost: press <b>Make live again</b> on an earlier version to
                            bring it back.
                        </p>
                    </div>
                    <Shot src="/guide/08-history.png" alt="Version history of the FICT procedure" w={896} h={600} />
                </div>
                <KeyPoint>At the start of every trimester, look through your documents. Schedules, fees and deadlines change most often.</KeyPoint>
            </Section>

            {/* 4 */}
            <Section id="refused" title="If a file is refused" shaded intro="The red message tells you why. Here is what to do.">
                <dl className="divide-y divide-slate-200 border-y border-slate-200">
                    {[
                        ["Almost no text could be read", "It is a scan or a picture.", "Upload the original Word file, or a PDF saved from Word."],
                        ["Full of escape codes / lines wrapped in quotes", "The text was saved by a computer program.", "Upload the original document."],
                        ["Broken characters", "The file was saved with the wrong settings.", "Save it again as Word or PDF and upload that."],
                        ["Letters split apart (U T A R)", "The PDF was made in an unusual way.", "Save the PDF again from Word, or upload the Word file."],
                        ["PDF is larger than 4 MB", "The file is too big.", "Upload the Word file instead, or split the PDF."],
                    ].map(([msg, why, fix]) => (
                        <div key={msg} className="grid gap-x-8 gap-y-1 py-5 md:grid-cols-[1.1fr_1fr_1.2fr]">
                            <dt className="text-lg font-bold text-utar-navy">“{msg}”</dt>
                            <dd className="text-base leading-relaxed text-slate-600">{why}</dd>
                            <dd className="text-base font-semibold leading-relaxed text-slate-900">{fix}</dd>
                        </div>
                    ))}
                </dl>
            </Section>

            <footer className="bg-utar-navy text-white">
                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-14 sm:px-8 md:flex-row md:items-center">
                    <div>
                        <h2 className={`${serif.className} text-3xl`}>Ready to upload?</h2>
                        <p className="mt-2 max-w-xl text-lg text-blue-100">For a new account, a forgotten password or any question, contact the UTARCHAT admin.</p>
                    </div>
                    <UploaderButton light big />
                </div>
            </footer>
        </div>
    );
}
