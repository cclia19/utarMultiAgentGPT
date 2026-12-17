/**
 * The Kampar bus timetable PDFs listed on the DGS page right now.
 *
 * The chatbot's own timetables (lib/busSchedule.ts) are typed in by hand. When
 * they run out, the bus reply links the PDF covering today straight from the
 * DGS page instead of a general "check the page" message, and the dev team
 * gets a reminder email (once a day) a few days before they run out.
 */
import { fetch as undiciFetch } from "undici";
import { getDirectoryDispatcher } from "./directoryTls.ts";
import { BUS_PAGE_URL, daysOfDataLeft, lastStoredDate, type LiveBusPdf } from "./busSchedule.ts";

const MONTHS: Record<string, string> = {
    jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
    jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

const pad = (n: string | number) => String(n).padStart(2, "0");
const validIso = (iso: string) => /^\d{4}-\d\d-\d\d$/.test(iso) && !Number.isNaN(Date.parse(iso)) && new Date(`${iso}T00:00:00Z`).toISOString().startsWith(iso);
const month = (name: string) => MONTHS[name.slice(0, 3).toLowerCase()];

/** Dates from the link text: "14-21 Dec 2026", "19/12/2026", "26 Oct 2026 until 5 Nov 2026". Pure. */
function rangeFromLabel(label: string): { from?: string; to?: string } {
    let m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s+(?:until|to|-|–)\s+(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(label);
    if (m && month(m[2]) && month(m[5])) return { from: `${m[3]}-${month(m[2])}-${pad(m[1])}`, to: `${m[6]}-${month(m[5])}-${pad(m[4])}` };
    m = /(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(label);
    if (m && month(m[3])) return { from: `${m[4]}-${month(m[3])}-${pad(m[1])}`, to: `${m[4]}-${month(m[3])}-${pad(m[2])}` };
    m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(label);
    if (m) return { from: `${m[3]}-${pad(m[2])}-${pad(m[1])}`, to: `${m[3]}-${pad(m[2])}-${pad(m[1])}` };
    m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(label);
    if (m && month(m[2])) return { from: `${m[3]}-${month(m[2])}-${pad(m[1])}` };
    return {};
}

/** Dates from the file name: "..._20261214_to_20261221.pdf" or "..._20261219_Sat.pdf". Pure. */
function rangeFromFile(url: string): { from?: string; to?: string } {
    const iso = (d: string) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
    const m = /_(\d{8})_to_(\d{8})\.pdf$/i.exec(url);
    if (m) return { from: iso(m[1]), to: iso(m[2]) };
    const one = /_(\d{8})(?:_[A-Za-z]+)?\.pdf$/i.exec(url);
    return one ? { from: iso(one[1]), to: iso(one[1]) } : {};
}

/** The timetable PDFs on the DGS bus page, with the dates they cover where known. Pure. */
export function parseBusPdfLinks(html: string, base = BUS_PAGE_URL): LiveBusPdf[] {
    const out: LiveBusPdf[] = [];
    const re = /<a[^>]+href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(String(html || "")))) {
        const label = m[2]
            .replace(/<[^>]+>/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&nbsp;/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        if (!label || /^read more$/i.test(label)) continue;
        let url: string;
        try {
            url = new URL(m[1], base).toString();
        } catch {
            continue;
        }
        if (out.some((p) => p.url === url)) continue;
        // The file name is the more reliable source (link text has had typos such as
        // "26 Oct 2026 until 22 Oct 2026"); fall back to the text when it is not a valid range.
        const file = rangeFromFile(url);
        const text = rangeFromLabel(label);
        const ok = (r: { from?: string; to?: string }) => r.from && validIso(r.from) && (!r.to || (validIso(r.to) && r.to >= r.from));
        const range = ok(file) ? file : ok(text) ? text : {};
        out.push({ label, url, ...range });
    }
    return out;
}

const CACHE_MS = 60 * 60 * 1000;
let cache: { at: number; pdfs: LiveBusPdf[] } | null = null;

/** The PDFs on the DGS page (cached for an hour), or null when the page cannot be read. */
export async function fetchLiveBusPdfs(): Promise<LiveBusPdf[] | null> {
    if (cache && Date.now() - cache.at < CACHE_MS) return cache.pdfs;
    try {
        const res = await undiciFetch(BUS_PAGE_URL, { dispatcher: getDirectoryDispatcher(), signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const pdfs = parseBusPdfLinks(await res.text());
        cache = { at: Date.now(), pdfs };
        return pdfs;
    } catch (err) {
        console.warn("[bus] could not read the DGS bus page:", (err as Error)?.message);
        return cache?.pdfs ?? null;
    }
}

/** Days before the stored timetables run out when the reminder starts. */
export const REMIND_DAYS = 5;

/** The reminder email for the dev team, or null when the stored timetables last longer. Pure. */
export function busDataReminder(now: Date): { subject: string; text: string } | null {
    const left = daysOfDataLeft(now);
    if (left > REMIND_DAYS) return null;
    const last = lastStoredDate();
    const subject =
        left < 0
            ? `UTARCHAT: Kampar bus timetables ran out on ${last}`
            : `UTARCHAT: Kampar bus timetables run out in ${left} day${left === 1 ? "" : "s"} (${last})`;
    const text = [
        left < 0
            ? `The chatbot's stored Kampar bus timetables ended on ${last}. Students asking about the bus now get links to the PDFs on the DGS page instead of times.`
            : `The chatbot's stored Kampar bus timetables end on ${last}.`,
        `Add the new timetables from ${BUS_PAGE_URL} to PERIODS in lib/busSchedule.ts (one period per PDF), then run the tests and deploy.`,
        "This email is sent at most once a day, when someone asks about the bus.",
    ].join("\n\n");
    return { subject, text };
}
