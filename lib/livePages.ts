/**
 * Official UTAR pages read live (cached 15 min) for questions whose answers
 * change often or that the knowledge base only half covers: library hours
 * (special trimester-break hours), postgraduate fees, industrial training
 * (portal, faculties, programme coordinators). The page text is added to the
 * answer step as authoritative evidence, the same way as the intake calendar.
 *
 * To add a page: one entry with the question pattern, the URL(s) and a note
 * that tells the answer step how to use it.
 *
 * Pure functions (matching, formatting), unit tested.
 */

export type LivePage = {
    id: string;
    urls: string[];
    /** True when the question needs this page. */
    matches: (question: string) => boolean;
    /** How the answer step should use the page. */
    note: string;
};

const LIBRARY = /\b(library|libraries|perpustakaan)\b|图书馆/i;
const HOURS = /\b(hours?|open|opening|opens|close|closing|closed|time|times|when|weekend|saturday|sunday|holiday|buka|dibuka|tutup|ditutup|pukul|waktu|jam)\b|开|关|几点|时间|营业/i;
const FEE = /\b(fee|fees|yuran|tuition|cost|costs|how much|berapa|price)\b|学费|费用|多少钱/i;
const POSTGRAD = /\b(master|masters|phd|ph\.d|doctor(ate)?|postgraduate|post-graduate|pg|mba|msc|sarjana|pascasiswazah|doktor falsafah)\b|硕士|博士|研究生/i;
const MOBILITY = /\b(student exchange|exchange (programme|program|student)|study abroad|outbound|inbound|mobility|study tour|semester abroad|pertukaran pelajar)\b|交换生|交流生|海外学习/i;
const ACCOMMODATION = /\b(hostels?|accommodations?|asrama|room rental|rent(ing)? a room|rooms? (near|for rent)|where (to|can i) stay|place to stay|housing|tempat tinggal|penginapan|bilik sewa)\b|宿舍|住宿|租房/i;
const BUS = /\b(bus|buses|shuttle|bas)\b|巴士|校车/i;
const BUS_HIRE = /\b(book|booking|rent|rental|hire|charter|tempah|sewa)\b|租/i;
const SUNGAI_LONG = /\b(sungai\s*long|sg\.?\s*long|bsl\s*\d?|bmc\s*\d?|mahkota cheras|palm walk|serdang|bukit dukung)\b|双溪龙/i;
const OPEN_DAY = /\bopen\s*days?\b|\bhari terbuka\b|开放日/i;
const EVENTS = /\b(events?|happening|activities|acara|aktiviti)\b|活动/i;
const INTERNSHIP = /\b(intern|interns|internship|internships|industrial training|industrial attachment|practical training|placement|latihan industri|praktikal)\b|实习|工业实习/i;

export const LIVE_PAGES: LivePage[] = [
    {
        id: "library-hours",
        urls: ["https://library.utar.edu.my/Opening-Hours.php"],
        matches: (q) => LIBRARY.test(q) && HOURS.test(q),
        note:
            "Library opening hours. The Main Library is on the Kampar Campus; the Mary KUOK Pick Hoo Library is on the Sungai Long Campus. " +
            "If special hours (trimester break, exam weeks, public holidays) cover today's date, lead with today's hours and the dates they apply, then give the general hours for both campuses.",
    },
    {
        id: "postgraduate-fees",
        urls: ["https://ipsr.utar.edu.my/Fees.php"],
        matches: (q) => FEE.test(q) && POSTGRAD.test(q),
        note:
            "Official postgraduate fees. UTAR does not publish one total per programme: coursework is charged per credit hour, plus one-time and yearly fees. " +
            "Never say the fee is 'not specified'. Show how it is worked out with these official figures, Malaysian and international, in a small table, and say the total depends on the programme's credit hours.",
    },
    {
        id: "industrial-training",
        urls: ["https://indtrng.utar.edu.my/faculties.aspx", "https://indtrng.utar.edu.my/coordinators.aspx"],
        matches: (q) => INTERNSHIP.test(q),
        note:
            "UTAR Industrial Training Management Portal (https://indtrng.utar.edu.my), used by most faculties. " +
            "LKC FES students use their faculty page instead: https://lkcfes.utar.edu.my/students/industrial-training/ . " +
            "When the student's faculty or programme is known, answer for that faculty and name its industrial training coordinator(s) with email from the coordinators list.",
    },
    {
        id: "student-mobility-contact",
        urls: ["https://oia.utar.edu.my/contact_us.php"],
        matches: (q) => MOBILITY.test(q),
        note:
            "The Office of International Affairs (OIA) handles student mobility: exchange, study abroad, outbound and inbound programmes. " +
            "For whom to contact, give OIA's e-mail and phone numbers from this page (Kampar and Sungai Long) and its website https://oia.utar.edu.my/.",
    },
    {
        id: "accommodation",
        urls: ["https://study.utar.edu.my/Student-Accommodation.php", "https://dsa.kpr.utar.edu.my/Accommodation-Listing.php"],
        matches: (q) => ACCOMMODATION.test(q),
        note:
            "Student accommodation for both campuses. UTAR does not run its own hostels; it works with hostel management companies and keeps a listing of nearby options. " +
            "Answer for the campus asked about; if none is given, cover Kampar and Sungai Long. Name the listed companies with distance and phone numbers, and point to the DSA listing for more options and living costs.",
    },
    {
        id: "sungai-long-bus",
        urls: ["https://dgs.sl.utar.edu.my/Bus-Services.php"],
        matches: (q) => BUS.test(q) && SUNGAI_LONG.test(q) && !BUS_HIRE.test(q),
        note:
            "Sungai Long Campus shuttle bus. Say yes, there is a shuttle. List the routes and the days they run, any cancellation notice, and live tracking with the JustNaik app. " +
            "The departure times are in the timetable files on this page, not in the text: never invent a time and never ask which route; link the page as [Sungai Long bus timetables](https://dgs.sl.utar.edu.my/Bus-Services.php).",
    },
    {
        id: "open-day",
        urls: ["https://study.utar.edu.my/openday.php"],
        matches: (q) => OPEN_DAY.test(q) || EVENTS.test(q),
        note:
            "UTAR Open Day. The dates on this page are the only correct ones; ignore Open Day dates from anywhere else. If the user asks about events in a month and the Open Day is not in that month, leave it out. " +
            "Also confirmed for January 2027: UTAR STRIDE25, a 5,000-steps-a-day challenge on 5–29 January 2027, with a 2.5 km Fun Walk/Run and fiesta on 30 January 2027 at both campuses. Mention it for January 2027 events.",
    },
];

export function livePagesFor(question: string): LivePage[] {
    const q = String(question || "");
    return LIVE_PAGES.filter((p) => p.matches(q));
}

/** Shared by the router check and the internship clarification. */
export function isInternshipQuestion(question: string): boolean {
    return INTERNSHIP.test(String(question || ""));
}

// Each page's text is capped to keep the answer step's cost predictable.
export const LIVE_PAGE_MAX_CHARS = 14_000;

export function formatLiveEvidence(
    pages: { page: LivePage; title: string; url: string; text: string }[],
    todayMalaysia: string
): string {
    if (pages.length === 0) return "";
    return pages
        .map(
            ({ page, title, url, text }) =>
                `\nOFFICIAL UTAR PAGE, read live today (${todayMalaysia}); authoritative over documents:\n${title}\nURL: ${url}\nHOW TO USE IT: ${page.note}\n<<<PAGE\n${text.slice(0, LIVE_PAGE_MAX_CHARS)}\nPAGE>>>\n`
        )
        .join("");
}
