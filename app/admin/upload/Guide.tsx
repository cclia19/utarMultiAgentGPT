import {
    AlertCircle,
    ArrowRight,
    BookOpen,
    CalendarClock,
    Check,
    CircleHelp,
    Clock,
    DollarSign,
    FileCheck2,
    FileText,
    FormInput,
    History,
    LifeBuoy,
    ListOrdered,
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
 * Staff guide to the UTARCHAT document uploader. Formal in tone and design
 * (the playful style is for the student chat). Shown at /admin/upload/guide
 * without sign-in, and linked from the uploader.
 */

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
    ["how", "How UTARCHAT uses your documents"],
    ["what", "What to upload"],
    ["files", "Accepted file types"],
    ["good", "Preparing a document"],
    ["steps", "Uploading a document"],
    ["update", "Keeping documents current"],
    ["refused", "When an upload is refused"],
] as const;

function Section({ n, id, title, intro, children }: { n: number; id: string; title: string; intro?: string; children: React.ReactNode }) {
    return (
        <section id={id} className="scroll-mt-4 rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
                <div className="flex items-baseline gap-3">
                    <span className="text-sm font-semibold text-slate-400">{String(n).padStart(2, "0")}</span>
                    <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                </div>
                {intro && <p className="mt-1 pl-9 text-sm text-slate-600">{intro}</p>}
            </div>
            <div className="px-6 py-5">{children}</div>
        </section>
    );
}

function Note({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "warn" }) {
    const style = tone === "warn" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-300 bg-slate-50 text-slate-800";
    return <div className={`flex gap-3 border-l-4 px-4 py-3 text-sm ${style}`}>{children}</div>;
}

/** A schematic of part of the upload page. */
function Screen({ children }: { children: React.ReactNode }) {
    return <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">{children}</div>;
}
function Field({ label, value, on }: { label: string; value: string; on?: boolean }) {
    return (
        <div className={`rounded border px-2 py-1.5 text-xs ${on ? "border-slate-700 bg-white ring-1 ring-slate-700" : "border-slate-200 bg-white"}`}>
            <div className="text-[10px] uppercase tracking-wide text-slate-400">{label}</div>
            <div className="text-slate-800">{value}</div>
        </div>
    );
}
function Btn({ children, primary }: { children: React.ReactNode; primary?: boolean }) {
    return <span className={`inline-block rounded px-2.5 py-1 text-xs font-medium ${primary ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700"}`}>{children}</span>;
}

function Step({ n, title, children, screen }: { n: number; title: string; children: React.ReactNode; screen: React.ReactNode }) {
    return (
        <div className="grid gap-4 border-t border-slate-100 py-5 first:border-t-0 first:pt-0 sm:grid-cols-[1fr_240px]">
            <div className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-slate-900 text-sm font-semibold text-slate-900">{n}</span>
                <div className="space-y-1.5 text-sm leading-relaxed text-slate-700">
                    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                    {children}
                </div>
            </div>
            <Screen>{screen}</Screen>
        </div>
    );
}

export default function UploadGuide() {
    return (
        <div className="space-y-5 text-slate-800">
            <header className="rounded-xl bg-slate-900 px-6 py-7 text-white sm:px-8">
                <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">UTARCHAT · Staff guide</div>
                <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Uploading department documents</h1>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
                    UTARCHAT answers students and staff using the documents departments upload, followed by UTAR&apos;s official web pages. The accuracy of its answers about your
                    department depends on these documents being complete, clear and current.
                </p>
                <div className="mt-6 grid gap-px overflow-hidden rounded-lg bg-slate-700 sm:grid-cols-3">
                    {[
                        [FileCheck2, "Upload the original document", "The official Word or PDF file, not a summary, scan or copy."],
                        [Split, "One topic per document", "For example, bus charges and the bus schedule as two separate uploads."],
                        [Users, "State who it applies to", "Students or staff, which campus, and from which date."],
                    ].map(([Icon, t, d]: any) => (
                        <div key={t} className="bg-slate-800 p-4">
                            <Icon className="h-5 w-5 text-slate-300" />
                            <div className="mt-2 text-sm font-semibold">{t}</div>
                            <div className="mt-0.5 text-xs leading-relaxed text-slate-400">{d}</div>
                        </div>
                    ))}
                </div>
            </header>

            <nav className="rounded-xl border border-slate-200 bg-white px-6 py-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Contents</div>
                <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    {SECTIONS.map(([id, label], i) => (
                        <li key={id}>
                            <a href={`#${id}`} className="text-slate-700 hover:text-slate-900 hover:underline">
                                <span className="mr-2 text-slate-400">{String(i + 1).padStart(2, "0")}</span>
                                {label}
                            </a>
                        </li>
                    ))}
                </ol>
            </nav>

            <Section n={1} id="how" title="How UTARCHAT uses your documents">
                <div className="grid items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
                    {[
                        [Upload, "Department uploads", "The official Word or PDF file"],
                        [ScanSearch, "UTARCHAT checks the file", "Confirms the text is readable, then stores it"],
                        [MessageSquare, "A student asks", "“How do I book the UTAR bus?”"],
                        [FileText, "UTARCHAT answers", "From your document, including form numbers and contacts"],
                    ].flatMap(([Icon, t, d]: any, i) => [
                        <div key={t} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                            <Icon className="h-5 w-5 text-slate-600" />
                            <div className="mt-2 text-sm font-semibold text-slate-900">{t}</div>
                            <div className="text-xs text-slate-600">{d}</div>
                        </div>,
                        i < 3 ? <ArrowRight key={`a${i}`} className="hidden h-5 w-5 self-center text-slate-300 sm:block" /> : null,
                    ])}
                </div>
                <div className="mt-4">
                    <Note>
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                            UTARCHAT only knows what is <b>written in the document</b>. If a form number, fee or office telephone number is not in the file, it cannot be given to
                            students.
                        </span>
                    </Note>
                </div>
            </Section>

            <Section n={2} id="what" title="What to upload" intro="Choose the matching document type when uploading.">
                <div className="overflow-hidden rounded-lg border border-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-2">Document type</th>
                                <th className="px-4 py-2">Example</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {DOC_TYPES.map((t) => {
                                const Icon = TYPE_ICON[t.id] ?? FileText;
                                return (
                                    <tr key={t.id}>
                                        <td className="px-4 py-2.5 font-medium text-slate-900">
                                            <span className="inline-flex items-center gap-2">
                                                <Icon className="h-4 w-4 text-slate-500" />
                                                {t.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5 text-slate-600">{t.example}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <h3 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wide text-red-700">Do not upload</h3>
                <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    {[
                        ["AI-generated summaries or rewritten copies.", "Upload the original document itself."],
                        ["Scans or photographs of paper documents.", "The text in an image cannot be read."],
                        ["Text copied out of another system or program.", "It arrives full of codes and cannot be read."],
                        ["Personal data.", "Name lists, IC or student ID numbers, results."],
                        ["Drafts, minutes or internal memos.", "Only approved documents."],
                        ["Superseded versions.", "Upload the newer version instead (section 6)."],
                    ].map(([t, d]) => (
                        <li key={t} className="flex gap-2">
                            <X className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                            <span>
                                <b className="font-medium text-slate-900">{t}</b> <span className="text-slate-600">{d}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section n={3} id="files" title="Accepted file types">
                <div className="overflow-hidden rounded-lg border border-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-2">File</th>
                                <th className="px-4 py-2">Accepted</th>
                                <th className="px-4 py-2">Notes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {[
                                ["Word (.docx)", "Recommended", true, "Tables are kept row by row. Images are not read, so put important information in text."],
                                ["PDF", "Yes", true, "Must be saved from Word, not scanned. Maximum 4 MB. Check: the text can be selected with the mouse."],
                                ["Text, Markdown, web page", "Yes", true, ".txt, .md, .html"],
                                ["Excel, PowerPoint, images", "No", false, "Save as PDF first (File → Save As → PDF), or copy the table into Word."],
                            ].map(([name, verdict, ok, note]: any) => (
                                <tr key={name}>
                                    <td className="px-4 py-2.5 font-medium text-slate-900">{name}</td>
                                    <td className="px-4 py-2.5">
                                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${ok ? "text-emerald-700" : "text-red-700"}`}>
                                            {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                                            {verdict}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-slate-600">{note}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Section>

            <Section n={4} id="good" title="Preparing a document">
                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        [
                            Split,
                            "One topic per document",
                            "Upload “Bus Rental Charges” and “Bus Schedule” separately, not as one combined file. A question about charges then returns the charges, not the timetable.",
                        ],
                        [
                            Users,
                            "State who it applies to",
                            "Students or staff; Kampar or Sungai Long; undergraduate, postgraduate or Foundation. The upload form asks for this, and UTARCHAT states it in its answers.",
                        ],
                        [
                            Table2,
                            "Include the details people ask for",
                            "Numbered steps, form numbers (e.g. FM-DGS-100), fees, deadlines, office location, telephone and email. Use real tables, not images of tables.",
                        ],
                    ].map(([Icon, t, d]: any) => (
                        <div key={t} className="rounded-lg border border-slate-200 p-4">
                            <Icon className="h-5 w-5 text-slate-600" />
                            <div className="mt-2 text-sm font-semibold text-slate-900">{t}</div>
                            <p className="mt-1 text-sm leading-relaxed text-slate-600">{d}</p>
                        </div>
                    ))}
                </div>

                <h3 className="mb-3 mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">Example</h3>
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-red-200">
                        <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-red-700">Difficult to answer from</div>
                        <div className="space-y-1 p-4 font-serif text-sm text-slate-700">
                            <div className="font-semibold">Notice 3 (final) v2</div>
                            <div>Please refer to the attached form.</div>
                            <div className="inline-block border border-dashed border-slate-300 px-2 py-2 font-sans text-xs text-slate-400">[image of a fee table]</div>
                        </div>
                        <p className="border-t border-red-100 px-4 py-2 text-xs text-slate-600">Unclear title; the steps are in another file; the fees are an image that cannot be read.</p>
                    </div>
                    <div className="rounded-lg border border-emerald-200">
                        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">Easy to answer from</div>
                        <div className="space-y-1 p-4 font-serif text-sm text-slate-700">
                            <div className="font-semibold">Procedure for Booking of UTAR Vehicle (2026)</div>
                            <div>1. Fill in form FM-DGS-100 and submit it to the DGS office…</div>
                            <div>Contact: DGS Kampar office: telephone, email, office hours</div>
                        </div>
                        <p className="border-t border-emerald-100 px-4 py-2 text-xs text-slate-600">Official title and year; numbered steps with the form number; contact details.</p>
                    </div>
                </div>
            </Section>

            <Section n={5} id="steps" title="Uploading a document" intro="The panels on the right show the relevant part of the upload page.">
                <Step
                    n={1}
                    title="Sign in with your department account"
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
                        The username is the department&apos;s short name followed by “chatbot”, for example <b>dgskprchatbot</b> (DGS Kampar), <b>dgsslchatbot</b> (DGS Sungai
                        Long) or <b>fictchatbot</b> (FICT). The first password is issued by the UTARCHAT administrator.
                    </p>
                    <p>Change the password after the first sign-in (“Change password”, top right).</p>
                </Step>
                <Step
                    n={2}
                    title="Describe the document"
                    screen={
                        <>
                            <Field label="Document type" value="Procedure / how-to" on />
                            <Field label="Applies to" value="Students and staff" on />
                            <Field label="Campus" value="Kampar campus" on />
                            <Field label="Effective from" value="01/10/2026" />
                        </>
                    }
                >
                    <p>Press “Upload a document”. Select the document type, who it applies to and the campus. Enter the effective and expiry dates if the document has them.</p>
                </Step>
                <Step
                    n={3}
                    title="Select the file and enter the title"
                    screen={
                        <>
                            <Field label="File" value="UTAR-Bus-Booking.docx" on />
                            <div className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-xs text-emerald-800">Readable · 4,210 characters</div>
                            <Field label="Title" value="Procedure for Booking of UTAR Bus (2026)" on />
                        </>
                    }
                >
                    <p>The page reads the file immediately and shows the text UTARCHAT will use. Check that it is the correct file.</p>
                    <p>If a red message appears instead, the file cannot be read; see section 7. Use the document&apos;s official title and year, not the file name.</p>
                </Step>
                <Step
                    n={4}
                    title="Confirm and upload"
                    screen={
                        <>
                            <div className="text-xs text-slate-700">☑ Official document, not a summary</div>
                            <div className="text-xs text-slate-700">☑ Current, approved version</div>
                            <div className="text-xs text-slate-700">☑ No personal data</div>
                            <div className="text-right">
                                <Btn primary>Upload now</Btn>
                            </div>
                        </>
                    }
                >
                    <p>Confirm that the document is official, current and contains no personal data, and enter your name for the version history. Keep the page open until the confirmation message appears.</p>
                </Step>
                <Step
                    n={5}
                    title="Verify in UTARCHAT"
                    screen={
                        <>
                            <div className="ml-auto w-fit rounded bg-slate-800 px-2.5 py-1 text-xs text-white">How do I book the UTAR bus?</div>
                            <div className="w-fit rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">Fill in the booking form and…</div>
                        </>
                    }
                >
                    <p>Shortly afterwards, ask UTARCHAT a question the document answers. If the answer is incomplete, check that the information is written in the document, then upload a newer version.</p>
                </Step>
            </Section>

            <Section n={6} id="update" title="Keeping documents current" intro="Every file UTARCHAT uses for your department is listed on your page with its date. Review the list and act on anything outdated.">
                <div className="overflow-hidden rounded-lg border border-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-2">Situation</th>
                                <th className="px-4 py-2">Action</th>
                                <th className="px-4 py-2">Result</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {[
                                [Upload, "The document has changed", "Upload newer version", "The new version is used at once. Earlier versions are kept in History."],
                                [RotateCcw, "A mistake was uploaded", "History → Make live again", "Any earlier version is restored."],
                                [Trash2, "The document is no longer valid", "Remove", "UTARCHAT stops using it. It can be restored from History."],
                                [History, "The file is marked “Old uploader”", "Upload newer version", "Uploaded before version history existed. The newer version replaces it and is tracked from then on."],
                            ].map(([Icon, situation, action, result]: any) => (
                                <tr key={situation}>
                                    <td className="px-4 py-3 font-medium text-slate-900">
                                        <span className="inline-flex items-center gap-2">
                                            <Icon className="h-4 w-4 text-slate-500" />
                                            {situation}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <Btn>{action}</Btn>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">{result}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="mt-4">
                    <Note tone="warn">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>
                            <b>At the start of every trimester</b>, review your documents. Schedules, fees and deadlines change most often. Documents older than six months are
                            marked on your page for review.
                        </span>
                    </Note>
                </div>
            </Section>

            <Section n={7} id="refused" title="When an upload is refused" intro="The message on screen states the reason.">
                <div className="overflow-hidden rounded-lg border border-slate-200">
                    <table className="min-w-full text-sm">
                        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-2">Message</th>
                                <th className="px-4 py-2">Cause</th>
                                <th className="px-4 py-2">What to do</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {[
                                ["Almost no text could be read", "The file is a scan or an image.", "Upload the original Word file, or a PDF saved from Word."],
                                ["Full of escape codes / lines wrapped in quotes", "The text was saved by a computer program.", "Upload the original document."],
                                ["Broken characters", "The file was saved with the wrong encoding.", "Save it again as Word or PDF and upload that."],
                                ["Letters split apart (U T A R)", "The PDF was produced in an unusual way.", "Save the PDF again from Word, or upload the Word file."],
                                ["PDF is larger than 4 MB", "The file is too large.", "Upload the Word file, or split the PDF."],
                            ].map(([msg, cause, fix]) => (
                                <tr key={msg}>
                                    <td className="px-4 py-3 font-medium text-red-700">{msg}</td>
                                    <td className="px-4 py-3 text-slate-600">{cause}</td>
                                    <td className="px-4 py-3 text-slate-800">{fix}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Section>

            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4">
                <LifeBuoy className="h-6 w-6 shrink-0 text-slate-500" />
                <div className="text-sm text-slate-700">
                    <b className="text-slate-900">Support.</b> For a new account, a password reset or any question about the uploader, contact the UTARCHAT administrator.
                </div>
            </div>
        </div>
    );
}
