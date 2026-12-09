/**
 * The structured facts every staff upload must carry, so the chatbot can say
 * who a document applies to (the "applies to" rule) and when it is valid.
 * Shared by the upload page and the upload API. Pure.
 */
export const DOC_TYPES = [
    { id: "procedure", label: "Procedure / how-to", example: "Procedure for Booking of UTAR Vehicle" },
    { id: "guideline", label: "Guideline / policy / rules", example: "Guideline on Online Venue Booking" },
    { id: "form", label: "Form (with instructions)", example: "FM-DGS-100 Vehicle Booking Form" },
    { id: "fees", label: "Fees / charges", example: "Bus Rental Charges 2026" },
    { id: "schedule", label: "Schedule / timetable / calendar", example: "Bus Schedule, Oct 2026 trimester" },
    { id: "faq", label: "FAQ", example: "Library FAQ" },
    { id: "contacts", label: "Contacts / office hours / location", example: "DGS Kampar contacts and office hours" },
    { id: "handbook", label: "Handbook / guide", example: "FICT Student Handbook 2026" },
] as const;

export const AUDIENCES = [
    { id: "students", label: "Students" },
    { id: "staff", label: "Staff" },
    { id: "both", label: "Students and staff" },
    { id: "public", label: "Public / applicants" },
] as const;

export const CAMPUSES = [
    { id: "kampar", label: "Kampar campus" },
    { id: "sungai-long", label: "Sungai Long campus" },
    { id: "both", label: "Both campuses" },
] as const;

export type UploadDetails = { docType: string; audience: string; campus: string; effective?: string; validUntil?: string };

const label = (list: readonly { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? "";
const isDate = (s?: string) => !s || /^\d{4}-\d{2}-\d{2}$/.test(s);

/** What is missing or wrong, or null. */
export function detailsProblem(d: Partial<UploadDetails>): string | null {
    if (!label(DOC_TYPES, d.docType ?? "")) return "Choose what kind of document this is.";
    if (!label(AUDIENCES, d.audience ?? "")) return "Choose who the document is for.";
    if (!label(CAMPUSES, d.campus ?? "")) return "Choose which campus it applies to.";
    if (!isDate(d.effective) || !isDate(d.validUntil)) return "Dates must be YYYY-MM-DD.";
    if (d.effective && d.validUntil && d.validUntil < d.effective) return "“Valid until” is before “Effective from”.";
    return null;
}

/** A short header put above the document text so every answer knows who it applies to. */
export function detailsHeader(title: string, unitName: string, d: UploadDetails): string {
    const lines = [
        `Document: ${title}`,
        `Department: ${unitName}`,
        `Type: ${label(DOC_TYPES, d.docType)}`,
        `Applies to: ${label(AUDIENCES, d.audience)}, ${label(CAMPUSES, d.campus)}`,
        d.effective ? `Effective from: ${d.effective}` : "",
        d.validUntil ? `Valid until: ${d.validUntil}` : "",
    ].filter(Boolean);
    return lines.join("\n");
}

export function detailsMetadata(d: UploadDetails): Record<string, string> {
    return { doc_type: d.docType, audience: d.audience, campus: d.campus, effective: d.effective ?? "", valid_until: d.validUntil ?? "" };
}
