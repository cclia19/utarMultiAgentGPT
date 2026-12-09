import {
    ArrowRight,
    BookOpen,
    Bot,
    CalendarClock,
    Check,
    CheckCircle2,
    FileText,
    FileUp,
    History,
    LogIn,
    MessageCircleQuestion,
    ScanLine,
    ShieldAlert,
    Sparkles,
    Split,
    Table2,
    Users,
    X,
    XCircle,
} from "lucide-react";
import { DOC_TYPES } from "@/lib/kb/uploadDetails";

/**
 * "How to upload": what UTARCHAT needs from each department, and how to use
 * this page. Shown before sign-in (/admin/upload/guide) and as a tab after.
 */

function Section({ n, title, children, icon: Icon }: { n?: number; title: string; children: React.ReactNode; icon: any }) {
    return (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="mb-4 flex items-center gap-3 text-base font-semibold text-zinc-900">
                {n !== undefined ? (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm text-white">{n}</span>
                ) : (
                    <Icon className="h-5 w-5 text-zinc-500" />
                )}
                {title}
            </h2>
            {children}
        </section>
    );
}

function FlowBox({ icon: Icon, title, text, tone }: { icon: any; title: string; text: string; tone: string }) {
    return (
        <div className={`flex-1 rounded-xl border p-3 ${tone}`}>
            <Icon className="mb-1.5 h-5 w-5" />
            <div className="text-sm font-semibold">{title}</div>
            <div className="text-xs opacity-80">{text}</div>
        </div>
    );
}

function Arrow() {
    return <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-zinc-300 sm:rotate-0" />;
}

function Do({ children }: { children: React.ReactNode }) {
    return (
        <li className="flex gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{children}</span>
        </li>
    );
}
function Dont({ children }: { children: React.ReactNode }) {
    return (
        <li className="flex gap-2">
            <X className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{children}</span>
        </li>
    );
}

/** A small drawing of a part of this page, for the step-by-step. */
function MockField({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
    return (
        <div className={`rounded-md border px-2 py-1 text-[11px] ${highlight ? "border-blue-400 bg-blue-50 ring-2 ring-blue-200" : "border-zinc-200 bg-white"}`}>
            <span className="text-zinc-400">{label} </span>
            <span className="text-zinc-700">{value}</span>
        </div>
    );
}

function Step({ n, title, text, mock }: { n: number; title: string; text: React.ReactNode; mock: React.ReactNode }) {
    return (
        <div className="grid items-start gap-3 sm:grid-cols-[1fr_220px]">
            <div className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">{n}</span>
                <div>
                    <div className="text-sm font-semibold text-zinc-900">{title}</div>
                    <div className="text-sm text-zinc-600">{text}</div>
                </div>
            </div>
            <div className="space-y-1 rounded-lg border border-zinc-200 bg-zinc-50 p-2">{mock}</div>
        </div>
    );
}

export default function UploadGuide({ compact = false }: { compact?: boolean }) {
    return (
        <div className="space-y-4">
            {!compact && (
                <div className="rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-700 p-6 text-white shadow-sm">
                    <div className="mb-1 flex items-center gap-2 text-xs uppercase tracking-wide text-zinc-300">
                        <BookOpen className="h-4 w-4" /> Upload guide
                    </div>
                    <h1 className="text-xl font-semibold sm:text-2xl">Give UTARCHAT your department&apos;s official documents</h1>
                    <p className="mt-2 max-w-2xl text-sm text-zinc-300">
                        UTARCHAT answers students and staff only from what departments upload here, then from UTAR&apos;s official web pages. Good uploads mean correct answers about your
                        department. This guide takes 5 minutes.
                    </p>
                </div>
            )}

            <Section title="How your document reaches a student" icon={Bot}>
                <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                    <FlowBox icon={FileText} title="You upload" text="The official Word or PDF file" tone="border-blue-200 bg-blue-50 text-blue-900" />
                    <Arrow />
                    <FlowBox icon={ScanLine} title="UTARCHAT reads it" text="Checks the text is readable, then indexes it" tone="border-violet-200 bg-violet-50 text-violet-900" />
                    <Arrow />
                    <FlowBox icon={MessageCircleQuestion} title="A student asks" text="“How do I book the UTAR bus?”" tone="border-amber-200 bg-amber-50 text-amber-900" />
                    <Arrow />
                    <FlowBox icon={CheckCircle2} title="Answer from your file" text="With your contacts and form numbers" tone="border-emerald-200 bg-emerald-50 text-emerald-900" />
                </div>
                <p className="mt-3 text-xs text-zinc-500">
                    The chatbot only knows what is written in the file. If the bus booking form number, fee or office phone is not in your document, it cannot tell students.
                </p>
            </Section>

            <Section n={1} title="What to upload" icon={FileText}>
                <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-800">
                            <CheckCircle2 className="h-4 w-4" /> Upload
                        </div>
                        <ul className="space-y-1.5 text-sm text-zinc-700">
                            <Do>Procedures and how-to steps students or staff follow</Do>
                            <Do>Guidelines, policies and rules (the official version)</Do>
                            <Do>Forms, with how to fill them in and where to submit</Do>
                            <Do>Fees and charges, schedules, timetables</Do>
                            <Do>FAQs your office answers again and again</Do>
                            <Do>Contacts, office hours and locations, for each campus</Do>
                        </ul>
                    </div>
                    <div className="rounded-xl border border-red-200 bg-red-50/50 p-4">
                        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-800">
                            <XCircle className="h-4 w-4" /> Do not upload
                        </div>
                        <ul className="space-y-1.5 text-sm text-zinc-700">
                            <Dont>
                                <b>AI-written summaries</b> or rewritten copies. Upload the original document itself
                            </Dont>
                            <Dont>
                                <b>Scans or photos</b> of paper documents (the text cannot be read)
                            </Dont>
                            <Dont>
                                Text copied out of another system or program (it arrives full of codes)
                            </Dont>
                            <Dont>
                                <b>Personal data</b>: name lists, IC or student ID lists, results
                            </Dont>
                            <Dont>Drafts, minutes, internal memos, anything not yet approved</Dont>
                            <Dont>Out-of-date versions. Replace them (see step 5)</Dont>
                        </ul>
                    </div>
                </div>
                <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="text-left text-xs text-zinc-500">
                            <tr>
                                <th className="py-1 pr-3">File type</th>
                                <th className="py-1 pr-3">Use it?</th>
                                <th className="py-1">Notes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 text-zinc-700">
                            <tr>
                                <td className="py-1.5 pr-3 font-medium">Word (.docx)</td>
                                <td className="py-1.5 pr-3 text-emerald-700">Best</td>
                                <td className="py-1.5">Tables stay row by row. Images are left out, so put important information in text.</td>
                            </tr>
                            <tr>
                                <td className="py-1.5 pr-3 font-medium">PDF</td>
                                <td className="py-1.5 pr-3 text-emerald-700">Yes</td>
                                <td className="py-1.5">Exported from Word, not scanned. Up to 4 MB.</td>
                            </tr>
                            <tr>
                                <td className="py-1.5 pr-3 font-medium">Text / Markdown / web page</td>
                                <td className="py-1.5 pr-3 text-emerald-700">Yes</td>
                                <td className="py-1.5">.txt, .md, .html</td>
                            </tr>
                            <tr>
                                <td className="py-1.5 pr-3 font-medium">Excel, PowerPoint, images</td>
                                <td className="py-1.5 pr-3 text-red-700">No</td>
                                <td className="py-1.5">Save as PDF first (File → Save As → PDF), or copy the table into Word.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </Section>

            <Section n={2} title="Make each document easy to answer from" icon={Sparkles}>
                <div className="grid gap-3 md:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200 p-4">
                        <Split className="mb-2 h-5 w-5 text-zinc-500" />
                        <div className="text-sm font-semibold">One topic per document</div>
                        <p className="mt-1 text-sm text-zinc-600">
                            “Bus Rental Charges” and “Bus Schedule” as two uploads, not one file with everything. Students asking about charges then get charges, not the timetable.
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 p-4">
                        <Users className="mb-2 h-5 w-5 text-zinc-500" />
                        <div className="text-sm font-semibold">Say who it applies to</div>
                        <p className="mt-1 text-sm text-zinc-600">
                            Students or staff? Kampar or Sungai Long? Undergraduate, postgraduate, Foundation? The upload form asks, and the chatbot repeats it in answers.
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 p-4">
                        <Table2 className="mb-2 h-5 w-5 text-zinc-500" />
                        <div className="text-sm font-semibold">Include the details people ask for</div>
                        <p className="mt-1 text-sm text-zinc-600">Numbered steps, form numbers (e.g. FM-DGS-100), fees, deadlines, office, phone and email. Real tables, not pictures of tables.</p>
                    </div>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-zinc-50 p-3 text-xs">
                        <div className="mb-1 font-semibold text-red-700">Hard to answer from</div>
                        <div className="font-mono text-zinc-600">Title: “Notice 3 (final) v2”</div>
                        <div className="font-mono text-zinc-600">“Please refer to the attached form.”</div>
                        <div className="font-mono text-zinc-600">[photo of a fee table]</div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 text-xs">
                        <div className="mb-1 font-semibold text-emerald-700">Easy to answer from</div>
                        <div className="font-mono text-zinc-600">Title: “Procedure for Booking of UTAR Vehicle (2026)”</div>
                        <div className="font-mono text-zinc-600">“1. Fill in form FM-DGS-100 and submit it to the DGS office…”</div>
                        <div className="font-mono text-zinc-600">“Contact: DGS Kampar office: phone, email, office hours”</div>
                    </div>
                </div>
            </Section>

            <Section n={3} title="Choose the right document type" icon={FileText}>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {DOC_TYPES.map((t) => (
                        <div key={t.id} className="rounded-lg border border-zinc-200 px-3 py-2">
                            <div className="text-sm font-medium text-zinc-900">{t.label}</div>
                            <div className="text-xs text-zinc-500">e.g. {t.example}</div>
                        </div>
                    ))}
                </div>
            </Section>

            <Section n={4} title="Upload, step by step" icon={FileUp}>
                <div className="space-y-5">
                    <Step
                        n={1}
                        title="Sign in with your department's account"
                        text={
                            <>
                                Your username is your department&apos;s code plus “chatbot”, e.g. <b>dgskprchatbot</b> for DGS Kampar or <b>fictchatbot</b> for FICT. The UTARCHAT admin
                                gives you the first password; change it after signing in (“Change password”, top right).
                            </>
                        }
                        mock={
                            <>
                                <MockField label="Username" value="dgskprchatbot" highlight />
                                <MockField label="Password" value="••••••••••" />
                                <div className="rounded-md bg-zinc-900 py-1 text-center text-[11px] text-white">
                                    <LogIn className="mr-1 inline h-3 w-3" />
                                    Sign in
                                </div>
                            </>
                        }
                    />
                    <Step
                        n={2}
                        title="Describe the document"
                        text="Pick the document type, who it is for, the campus, and (if it has them) the date it takes effect and the date it expires."
                        mock={
                            <>
                                <MockField label="Type" value="Procedure / how-to" highlight />
                                <MockField label="For" value="Students and staff" highlight />
                                <MockField label="Campus" value="Kampar campus" highlight />
                                <MockField label="Effective from" value="2026-10-01" />
                            </>
                        }
                    />
                    <Step
                        n={3}
                        title="Give it a clear title and choose the file"
                        text="Use the document's official name and year. The page reads the file straight away and shows you what UTARCHAT will see, so you can check it before uploading."
                        mock={
                            <>
                                <MockField label="Title" value="Procedure for Booking of UTAR Bus (2026)" highlight />
                                <MockField label="File" value="UTAR-Bus-Booking.docx" highlight />
                                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] text-emerald-800">✓ Readable · 4,210 characters</div>
                            </>
                        }
                    />
                    <Step
                        n={4}
                        title="Tick the checklist and upload"
                        text="Confirm it is the official, current version and contains no personal data. Indexing takes about a minute."
                        mock={
                            <>
                                <div className="text-[11px] text-zinc-600">☑ Official, approved version</div>
                                <div className="text-[11px] text-zinc-600">☑ No personal data</div>
                                <div className="rounded-md bg-zinc-900 py-1 text-center text-[11px] text-white">Upload</div>
                            </>
                        }
                    />
                    <Step
                        n={5}
                        title="Test it in UTARCHAT"
                        text="A few minutes later, ask the chatbot a question your document answers. If the answer is wrong or missing, check that the detail is written in the document."
                        mock={
                            <>
                                <div className="ml-auto w-fit rounded-lg bg-blue-600 px-2 py-1 text-[11px] text-white">How do I book the UTAR bus?</div>
                                <div className="w-fit rounded-lg bg-white px-2 py-1 text-[11px] text-zinc-700 shadow-sm">Fill in the booking form at least…</div>
                            </>
                        }
                    />
                </div>
            </Section>

            <Section n={5} title="Keep it up to date" icon={History}>
                <div className="grid gap-3 md:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200 p-4">
                        <div className="text-sm font-semibold">Document changed?</div>
                        <p className="mt-1 text-sm text-zinc-600">
                            Press <b>New version</b> next to it and upload the new file. Students immediately get the new version; the old one is kept in History.
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 p-4">
                        <div className="text-sm font-semibold">Made a mistake?</div>
                        <p className="mt-1 text-sm text-zinc-600">
                            <b>History → Make live again</b> brings back any earlier version in one click.
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 p-4">
                        <div className="text-sm font-semibold">No longer valid?</div>
                        <p className="mt-1 text-sm text-zinc-600">
                            Press <b>Remove</b>. Old uploads from the previous uploader are listed under the table: use <b>Replace with new version</b> on them.
                        </p>
                    </div>
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
                    At the start of each trimester, check your documents: schedules, fees and deadlines change most often.
                </div>
            </Section>

            <Section title="Why an upload can be refused" icon={ShieldAlert}>
                <ul className="grid gap-2 text-sm text-zinc-700 md:grid-cols-2">
                    <li className="rounded-lg bg-zinc-50 p-3">
                        <b>Almost no text could be read.</b> It is a scan or a picture. Upload the original Word file or a PDF exported from Word.
                    </li>
                    <li className="rounded-lg bg-zinc-50 p-3">
                        <b>Full of escape codes or quoted lines.</b> The text was saved by a program. Upload the original document instead.
                    </li>
                    <li className="rounded-lg bg-zinc-50 p-3">
                        <b>Broken characters.</b> Wrong encoding. Save the file again as Word or PDF.
                    </li>
                    <li className="rounded-lg bg-zinc-50 p-3">
                        <b>Letters split apart</b> (“U T A R”). Export the PDF again from Word, or upload the Word file.
                    </li>
                </ul>
                <p className="mt-3 text-xs text-zinc-500">Need help, a new account or a password reset? Contact the UTARCHAT admin.</p>
            </Section>
        </div>
    );
}
