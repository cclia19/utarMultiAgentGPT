/**
 * Kampar campus bus schedules, answered from data instead of Gemini.
 *
 * Gemini blocks (finishReason OTHER / RECITATION) most answers that reproduce
 * the bus timetable PDFs, and the File Search store held an expired June
 * schedule. So the current schedules live here as data, the reply picks the
 * schedule for today's date in Malaysia, and the tables are drawn in code.
 *
 * Source: https://dgs.kpr.utar.edu.my/Bus_Service.php (PDFs updated 30.09.2026
 * to 09.12.2026, read on 17 Dec 2026).
 * UPDATE EACH PERIOD: add the new period to PERIODS. Periods may overlap: the
 * shortest one covering today wins (an exam day beats the extra-trips week,
 * which beats the teaching weeks). After the last period ends, the reply lists
 * the official PDFs read live from the DGS page (lib/busLive.ts) instead of
 * showing old times, and the dev team gets a reminder email.
 *
 * Pure functions only (pass `now` in) so it can be unit tested.
 */

export const BUS_PAGE_URL = "https://dgs.kpr.utar.edu.my/Bus_Service.php";

type Stop =
    | "Stanford"
    | "Taman Mahsuri Impian"
    | "McDonald's bus stop"
    | "Champs Elysees / The Trails"
    | "Harvard & Cambridge"
    | "Westlake Homes";

type Route = {
    name: string;
    stops: Stop[];
    /**
     * One string per trip, as in the PDF:
     * "no | leaves UTAR | <one time per stop, or -> | back at UTAR".
     * A leading "*" on the trip number means not on Fridays. Notes in
     * brackets after a time, e.g. "7.00 am (D only)", are kept.
     * Date rules after the number, separated by ";":
     *   "10; only 2026-12-14 2026-12-15"  runs on those dates only
     *   "5; not 2027-01-08"               does not run on that date
     */
    trips: string[];
    notes?: string[];
};

type Period = {
    label: string;
    /** Inclusive, Malaysia dates. */
    from: string;
    to: string;
    days?: string;
    /** Buses run on this Saturday / Sunday too (e.g. an exam day). */
    weekendService?: boolean;
    /** Shown under the period line, e.g. "Buses use Blocks D and G only." */
    note?: string;
    pdfUrl: string;
    routes: Route[];
};

const STANFORD_MAHSURI_MCD: Route = {
    name: "Stanford, Taman Mahsuri Impian & McDonald's",
    stops: ["Stanford", "Taman Mahsuri Impian", "McDonald's bus stop"],
    trips: [
        "1 | 7.15 am | 7.25 am | 7.35 am | 7.40 am | 7.55 am",
        "2 | 7.55 am (from G-N-D) | - | 8.15 am | 8.20 am | 8.35 am",
        "3 | 9.00 am | 9.15 am | 9.25 am | 9.30 am | 9.45 am",
        "4 | 10.35 am | - | 10.50 am | 10.55 am | 11.10 am",
        "*5 | 12.45 pm | 1.00 pm | 1.10 pm | 1.15 pm | 1.30 pm",
        "6 | 3.00 pm | 3.15 pm | 3.25 pm | 3.30 pm | 3.45 pm",
        "7 | 4.30 pm | - | 4.45 pm | 4.50 pm | 5.05 pm",
        "8 | 6.15 pm | - | 6.30 pm | 6.35 pm | 6.50 pm",
    ],
};

const MAHSURI_CHAMPS_TRAILS: Route = {
    name: "Taman Mahsuri Impian, Champs Elysees & The Trails",
    stops: ["Taman Mahsuri Impian", "Champs Elysees / The Trails"],
    trips: [
        "1 | 7.15 am | - | 7.30 am | 7.50 am",
        "2 | 8.15 am | 8.35 am | - | 8.50 am",
        "3 | 9.10 am | - | 9.25 am | 9.45 am",
        "4 | 10.10 am | 10.30 am | - | 10.45 am",
        "5 | 11.10 am | 11.30 am | - | 11.45 am",
        "*6 | 1.10 pm | - | 1.25 pm | 1.45 pm",
        "7 | 2.15 pm | 2.35 pm | - | 2.50 pm",
        "8 | 4.15 pm | - | 4.30 pm | 4.50 pm",
        "9 | 5.15 pm | 5.35 pm | - | 5.50 pm",
        "10 | 6.15 pm | - | 6.30 pm | 6.45 pm",
        "11 | 8.40 pm | 9.00 pm | 9.15 pm | 9.30 pm",
    ],
    notes: ["Meadow Park residents can walk to The Trails bus stop."],
};

const HARVARD_CAMBRIDGE: Route = {
    name: "Harvard & Cambridge",
    stops: ["Harvard & Cambridge"],
    trips: [
        "1 | 7.00 am (D only) | 7.10 am | 7.25 am (D only)",
        "2 | 7.35 am (D only) | 7.45 am | 8.00 am",
        "3 | 8.10 am | 8.25 am | 8.40 am",
        "4 | 9.10 am | 9.25 am | 9.40 am",
        "5 | 10.10 am | 10.25 am | 10.40 am",
        "6 | 11.10 am | 11.25 am | 11.40 am",
        "*7 | 1.10 pm | 1.25 pm | 1.40 pm",
        "8 | 2.20 pm | 2.35 pm | 2.50 pm",
        "9 | 3.10 pm | 3.25 pm | 3.40 pm",
        "10 | 4.10 pm | 4.25 pm | 4.40 pm",
        "11 | 5.10 pm | 5.25 pm | 5.40 pm",
        "12 | 6.15 pm | 6.30 pm | 6.45 pm",
    ],
};

export const PERIODS: Period[] = [
    {
        label: "October 2026 trimester: Foundation teaching weeks and Degree orientation week",
        from: "2026-10-12",
        to: "2026-10-23",
        days: "Monday to Friday",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/01Oct26_FTWnDOR_20261012_to_20261023.pdf",
        routes: [
            STANFORD_MAHSURI_MCD,
            MAHSURI_CHAMPS_TRAILS,
            HARVARD_CAMBRIDGE,
            {
                name: "Westlake Homes I",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.00 am (D only) | 7.10 am | 7.30 am (D only)",
                    "2 | 7.30 am (D only) | 7.40 am | 8.00 am",
                    "3 | 8.45 am | 9.00 am | 9.20 am",
                    "4 | 9.45 am | 10.00 am | 10.20 am",
                    "5 | 10.45 am | 11.00 am | 11.20 am",
                    "*6 | 12.00 pm | 12.15 pm | 12.35 pm",
                    "*7 | 2.00 pm | 2.15 pm | 2.35 pm",
                    "8 | 2.45 pm | 3.00 pm | 3.20 pm",
                    "9 | 3.45 pm | 4.00 pm | 4.20 pm",
                    "10 | 4.45 pm | 5.00 pm | 5.20 pm",
                    "11 | 6.05 pm | 6.20 pm | 6.35 pm",
                ],
            },
            {
                name: "Westlake Homes II",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.10 am (D only) | 7.20 am | 7.40 am",
                    "2 | 8.00 am | 8.15 am | 8.35 am",
                    "3 | 9.15 am | 9.30 am | 9.50 am",
                    "4 | 10.15 am | 10.30 am | 10.50 am",
                    "5 | 11.15 am | 11.30 am | 11.50 am",
                    "*6 | 1.15 pm | 1.30 pm | 1.50 pm",
                    "7 | 2.15 pm | 2.30 pm | 2.50 pm",
                    "8 | 3.15 pm | 3.30 pm | 3.50 pm",
                    "9 | 4.15 pm | 4.30 pm | 4.50 pm",
                    "10 | 5.15 pm | 5.30 pm | 5.50 pm",
                    "11 | 6.30 pm | 6.45 pm | 7.00 pm",
                ],
            },
        ],
    },
    {
        // The PDF says "until further notice" (its file name says 13 Dec 2026). It runs
        // until the next full schedule starts on 23 Dec; the mid-term extra trips
        // (14-21 Dec) and the exam day (19 Dec) are their own periods below.
        label: "October 2026 trimester: teaching weeks",
        from: "2026-10-26",
        to: "2026-12-22",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/03Oct26_TW_20261026_to_20261213.pdf",
        routes: [
            STANFORD_MAHSURI_MCD,
            MAHSURI_CHAMPS_TRAILS,
            HARVARD_CAMBRIDGE,
            {
                name: "Harvard & Cambridge and Westlake Homes",
                stops: ["Harvard & Cambridge", "Westlake Homes"],
                trips: [
                    "1 | 7.10 am (D only) | 7.20 am | 7.25 am | 7.45 am",
                    "2 | 8.40 am | 8.55 am | 9.00 am | 9.20 am",
                    "3 | 9.40 am | 9.55 am | 10.00 am | 10.20 am",
                    "4 | 10.40 am | 10.55 am | 11.00 am | 11.20 am",
                    "5 | 11.40 am | 11.55 am | 12.00 pm | 12.15 pm",
                    "*6 | 1.40 pm | 1.55 pm | 2.00 pm | 2.20 pm",
                    "7 | 2.40 pm | 2.55 pm | 3.00 pm | 3.20 pm",
                    "8 | 3.40 pm | 3.55 pm | 4.00 pm | 4.20 pm",
                    "9 | 4.40 pm | 4.55 pm | 5.00 pm | 5.20 pm",
                    "10 | 6.40 pm | 6.55 pm | 7.00 pm | 7.15 pm",
                    "11 | 8.15 pm | 8.30 pm | 8.35 pm | 8.50 pm",
                    "12 | 9.00 pm | 9.15 pm | 9.20 pm | 9.35 pm",
                ],
            },
            {
                name: "Westlake Homes I",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.00 am (D only) | 7.10 am | 7.30 am (D only)",
                    "2 | 7.30 am (D only) | 7.40 am | 8.00 am",
                    "3 | 9.00 am | 9.15 am | 9.35 am",
                    "4 | 10.00 am | 10.15 am | 10.35 am",
                    "5 | 11.00 am | 11.15 am | 11.35 am",
                    "6 | 12.00 pm | 12.15 pm | 12.30 pm",
                    "7 | 2.00 pm | 2.15 pm | 2.35 pm",
                    "8 | 3.00 pm | 3.15 pm | 3.35 pm",
                    "9 | 4.00 pm | 4.15 pm | 4.35 pm",
                    "10 | 5.00 pm | 5.15 pm | 5.35 pm",
                    "11 | 6.00 pm | 6.15 pm | 6.30 pm",
                ],
            },
            {
                name: "Westlake Homes II",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.00 am (D only) | 7.10 am | 7.30 am",
                    "2 | 8.00 am | 8.15 am | 8.35 am",
                    "3 | 9.15 am | 9.30 am | 9.50 am",
                    "4 | 10.15 am | 10.30 am | 10.50 am",
                    "5 | 11.15 am | 11.30 am | 11.50 am",
                    "6 | 1.15 pm | 1.30 pm | 1.50 pm",
                    "7 | 2.15 pm | 2.30 pm | 2.50 pm",
                    "8 | 3.15 pm | 3.30 pm | 3.50 pm",
                    "9 | 4.15 pm | 4.30 pm | 4.50 pm",
                    "10 | 5.15 pm | 5.30 pm | 5.50 pm",
                    "11 | 6.15 pm | 6.30 pm | 6.45 pm",
                ],
            },
            {
                name: "Westlake Homes III",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.10 am (D only) | 7.20 am | 7.40 am",
                    "2 | 7.55 am | 8.05 am | 8.25 am",
                    "3 | 9.30 am | 9.45 am | 10.05 am",
                    "4 | 10.30 am | 10.45 am | 11.05 am",
                    "5 | 11.30 am | 11.45 am | 12.00 pm",
                    "6 | 12.15 pm | 12.30 pm | 12.45 pm",
                    "7 | 2.30 pm | 2.45 pm | 3.05 pm",
                    "8 | 3.30 pm | 3.45 pm | 4.05 pm",
                    "9 | 4.30 pm | 4.45 pm | 5.05 pm",
                    "10 | 5.30 pm | 5.45 pm | 6.05 pm",
                    "11 | 6.20 pm | 6.35 pm | 6.50 pm",
                ],
            },
        ],
    },

    {
        label: "October 2026 trimester: teaching weeks with extra trips for the mid-term tests",
        from: "2026-12-14",
        to: "2026-12-21",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/06MidTerm_20261214_to_20261221.pdf",
        routes: [], // filled in below: the teaching-weeks routes plus the extra evening trips
    },
    {
        label: "October 2026 trimester: Degree examination day",
        from: "2026-12-19",
        to: "2026-12-19",
        weekendService: true,
        note: "Buses use Blocks D and G only.",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/07ExamAddTrip_20261219_Sat.pdf",
        routes: [
            {
                name: "Stanford, Taman Mahsuri Impian & McDonald's",
                stops: ["Stanford", "Taman Mahsuri Impian", "McDonald's bus stop"],
                trips: [
                    "1 | 7.45 am (D only) | 7.55 am | 8.05 am | 8.10 am | 8.25 am",
                    "2 | 9.20 am | - | 9.35 am | 9.40 am | 9.55 am",
                    "3 | 11.45 am | - | 12.00 pm | 12.05 pm | 12.20 pm",
                    "4 | 12.20 pm (from G-D) | 12.35 pm | 12.45 pm | 12.50 pm | 1.05 pm",
                    "5 | 2.40 pm | - | 2.55 pm | 3.00 pm | 3.15 pm",
                    "6 | 4.15 pm | 4.30 pm | 4.40 pm | 4.45 pm | 5.00 pm",
                    "7 | 5.15 pm | 5.30 pm | 5.40 pm | 5.45 pm | 6.00 pm",
                ],
            },
            {
                name: "Champs Elysees, The Trails & Taman Mahsuri Impian",
                stops: ["Champs Elysees / The Trails", "Taman Mahsuri Impian"],
                trips: [
                    "1 | 7.45 am | 8.00 am | 8.20 am | 8.35 am",
                    "2 | 10.15 am | 10.30 am | - | 10.50 am",
                    "3 | 12.10 pm | 12.25 pm | 12.45 pm | 1.00 pm",
                    "4 | 1.00 pm (from G-D) | 1.15 pm | 1.35 pm | 1.50 pm",
                    "5 | 4.15 pm | 4.30 pm | - | 4.50 pm",
                    "6 | 5.15 pm | 5.30 pm | 5.50 pm | 6.05 pm",
                ],
                notes: ["Meadow Park residents can walk to The Trails bus stop."],
            },
            {
                name: "Harvard & Cambridge and Westlake Homes",
                stops: ["Harvard & Cambridge", "Westlake Homes"],
                trips: [
                    "1 | 7.15 am (D only) | 7.25 am | 7.30 am | 7.45 am",
                    "2 | 7.55 am | 8.10 am | 8.15 am | 8.30 am",
                    "3 | 9.45 am | 10.00 am | 10.05 am | 10.20 am",
                    "4 | 11.45 am | 12.00 pm | 12.05 pm | 12.20 pm",
                    "5 | 12.20 pm | 12.35 pm | 12.40 pm | 12.55 pm",
                    "6 | 2.45 pm | 3.00 pm | 3.05 pm | 3.20 pm",
                    "7 | 4.10 pm | 4.25 pm | 4.30 pm | 4.45 pm",
                    "8 | 5.10 pm | 5.25 pm | 5.30 pm | 5.45 pm",
                ],
            },
            {
                name: "Harvard & Cambridge",
                stops: ["Harvard & Cambridge"],
                trips: ["1 | 12.20 pm | 12.35 pm | 12.50 pm", "2 | 1.00 pm | 1.15 pm | 1.30 pm", "3 | 3.00 pm | 3.15 pm | 3.30 pm", "4 | 4.15 pm | 4.30 pm | 4.45 pm", "5 | 5.15 pm | 5.30 pm | 5.45 pm"],
            },
            {
                name: "Westlake Homes I",
                stops: ["Westlake Homes"],
                trips: ["1 | 12.30 pm | 12.45 pm | 1.00 pm", "2 | 1.10 pm | 1.25 pm | 1.40 pm", "3 | 3.15 pm | 3.30 pm | 3.45 pm", "4 | 4.15 pm | 4.30 pm | 4.45 pm", "5 | 5.15 pm | 5.30 pm | 5.45 pm"],
            },
            {
                name: "Westlake Homes II",
                stops: ["Westlake Homes"],
                trips: ["1 | 12.15 pm | 12.30 pm | 12.45 pm", "2 | 1.00 pm | 1.15 pm | 1.30 pm", "3 | 2.20 pm | 2.35 pm | 2.50 pm", "4 | 4.20 pm | 4.35 pm | 4.50 pm", "5 | 5.20 pm | 5.35 pm | 5.50 pm"],
            },
        ],
    },
    {
        label: "October 2026 trimester",
        from: "2026-12-23",
        to: "2026-12-31",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/09Oct26_20261223_to_20261231.pdf",
        routes: [
            STANFORD_MAHSURI_MCD,
            MAHSURI_CHAMPS_TRAILS,
            HARVARD_CAMBRIDGE,
            {
                name: "Westlake Homes I",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.00 am (D only) | 7.10 am | 7.30 am (D only)",
                    "2 | 7.30 am (D only) | 7.40 am | 8.00 am",
                    "3 | 9.00 am | 9.15 am | 9.35 am",
                    "4 | 10.00 am | 10.15 am | 10.35 am",
                    "5 | 11.00 am | 11.15 am | 11.35 am",
                    "6 | 12.00 pm | 12.15 pm | 12.30 pm",
                    "*7 | 2.00 pm | 2.15 pm | 2.35 pm",
                    "8 | 3.00 pm | 3.15 pm | 3.35 pm",
                    "9 | 4.00 pm | 4.15 pm | 4.35 pm",
                    "10 | 5.00 pm | 5.15 pm | 5.35 pm",
                    "11 | 6.00 pm | 6.15 pm | 6.30 pm",
                ],
            },
            {
                name: "Westlake Homes II",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.00 am (D only) | 7.10 am | 7.30 am",
                    "2 | 8.00 am | 8.15 am | 8.35 am",
                    "3 | 9.15 am | 9.30 am | 9.50 am",
                    "4 | 10.15 am | 10.30 am | 10.50 am",
                    "5 | 11.15 am | 11.30 am | 11.50 am",
                    "*6 | 1.15 pm | 1.30 pm | 1.50 pm",
                    "7 | 2.15 pm | 2.30 pm | 2.50 pm",
                    "8 | 3.15 pm | 3.30 pm | 3.50 pm",
                    "9 | 4.15 pm | 4.30 pm | 4.50 pm",
                    "10 | 5.15 pm | 5.30 pm | 5.50 pm",
                    "11 | 6.15 pm | 6.30 pm | 6.45 pm",
                    "12 | 8.30 pm | 8.45 pm | 9.00 pm",
                ],
            },
        ],
    },
    {
        // The PDF also lists Friday times for some trips, but those trips do not run on Fri 8 Jan,
        // the only Friday in this week, so only the Monday-Thursday times are kept.
        label: "Foundation October 2026 trimester: examination week",
        from: "2027-01-04",
        to: "2027-01-08",
        days: "Monday to Friday",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/11FoundationExamWeek_20270104_to_202670108.pdf",
        routes: [
            {
                name: "Stanford, Taman Mahsuri Impian & McDonald's",
                stops: ["Stanford", "Taman Mahsuri Impian", "McDonald's bus stop"],
                trips: [
                    "1 | 7.45 am (D only) | 7.55 am | 8.05 am | 8.10 am | 8.25 am",
                    "2 | 11.15 am | 11.30 am | 11.40 am | 11.45 am | 12.00 pm",
                    "3 | 12.15 pm | - | 12.30 pm | 12.35 pm | 12.50 pm",
                    "4; not 2027-01-08 | 3.15 pm | - | 3.30 pm | 3.35 pm | 3.50 pm",
                    "5; not 2027-01-08 | 4.15 pm | 4.30 pm | 4.40 pm | 4.45 pm | 5.00 pm",
                    "6; only 2027-01-04 2027-01-05 | 7.20 pm | 7.35 pm | 7.45 pm | 7.50 pm | 8.05 pm",
                ],
            },
            {
                name: "Taman Mahsuri Impian, Champs Elysees & The Trails",
                stops: ["Taman Mahsuri Impian", "Champs Elysees / The Trails"],
                trips: [
                    "1 | 7.15 am (D only) | 7.30 am | - | 7.45 am",
                    "2 | 8.00 am | - | 8.15 am | 8.35 am",
                    "3 | 10.00 am | 10.15 am | - | 10.30 am",
                    "4 | 11.15 am | - | 11.30 am | 11.50 am",
                    "5; not 2027-01-08 | 1.00 pm | - | 1.15 pm | 1.35 pm",
                    "6; not 2027-01-08 | 3.20 pm | - | 3.35 pm | 3.55 pm",
                    "7; not 2027-01-08 | 4.20 pm | - | 4.35 pm | 4.55 pm",
                    "8; only 2027-01-04 2027-01-05 | 7.20 pm | - | 7.35 pm | 7.50 pm",
                ],
                notes: ["Meadow Park residents can walk to The Trails bus stop."],
            },
            {
                name: "Harvard & Cambridge and Westlake Homes",
                stops: ["Westlake Homes", "Harvard & Cambridge", "Westlake Homes"],
                trips: [
                    "1 | 7.25 am (D only) | - | 7.35 am | 7.40 am | 7.55 am",
                    "2 | 8.10 am (D only) | - | 8.20 am | 8.25 am | 8.40 am",
                    "3 | 11.15 am | 11.30 am | 11.35 am | - | 11.50 am",
                    "4 | 12.15 pm | - | 12.30 pm | 12.35 pm | 12.50 pm",
                    "5; not 2027-01-08 | 3.35 pm | - | 3.50 pm | 3.55 pm | 4.10 pm",
                    "6; not 2027-01-08 | 4.25 pm | 4.40 pm | 4.45 pm | - | 5.00 pm",
                    "7; only 2027-01-04 2027-01-05 | 7.20 pm | 7.35 pm | 7.40 pm | - | 7.55 pm",
                ],
            },
            {
                name: "Harvard & Cambridge",
                stops: ["Harvard & Cambridge"],
                trips: [
                    "1 | 7.15 am (D only) | 7.25 am | 7.40 am",
                    "2 | 7.55 am | 8.05 am | 8.20 am",
                    "3 | 9.10 am | 9.25 am | 9.40 am",
                    "4 | 11.10 am | 11.25 am | 11.40 am",
                    "5; not 2027-01-08 | 1.00 pm | 1.15 pm | 1.30 pm",
                    "6; not 2027-01-08 | 3.10 pm | 3.25 pm | 3.40 pm",
                    "7; not 2027-01-08 | 4.10 pm | 4.25 pm | 4.40 pm",
                ],
            },
            {
                name: "Westlake Homes I",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.00 am (D only) | 7.10 am | 7.25 am (D only)",
                    "2 | 7.35 am (D only) | 7.45 am | 8.05 am",
                    "3 | 8.15 am (D only) | 8.30 am | 8.50 am",
                    "4 | 11.10 am | 11.25 am | 11.45 am",
                    "5; not 2027-01-08 | 12.55 pm | 1.10 pm | 1.30 pm",
                    "6; not 2027-01-08 | 3.05 pm | 3.20 pm | 3.40 pm",
                    "7; not 2027-01-08 | 4.05 pm | 4.20 pm | 4.40 pm",
                    "8; only 2027-01-04 | 7.15 pm | 7.30 pm | 7.45 pm",
                ],
            },
            {
                name: "Westlake Homes II",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.15 am (D only) | 7.25 am | 7.40 am",
                    "2 | 7.55 am (D only) | 8.05 am | 8.25 am",
                    "3 | 10.00 am | 10.15 am | 10.35 am",
                    "4 | 11.20 am | 11.35 am | 11.55 am",
                    "5; not 2027-01-08 | 1.05 pm | 1.20 pm | 1.40 pm",
                    "6; not 2027-01-08 | 3.25 pm | 3.40 pm | 4.00 pm",
                    "7; not 2027-01-08 | 4.15 pm | 4.30 pm | 4.50 pm",
                ],
            },
        ],
    },
    {
        label: "October 2026 trimester break",
        from: "2027-01-11",
        to: "2027-01-15",
        days: "Monday to Friday",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/13Oct26TrimesterBreak_20270111_to_20270115.pdf",
        routes: [
            {
                name: "Taman Mahsuri Impian, Harvard & Cambridge and Westlake Homes",
                stops: ["Taman Mahsuri Impian", "Harvard & Cambridge", "Westlake Homes"],
                trips: [
                    "1 | 8.00 am | 8.15 am | 8.25 am | 8.30 am | 8.45 am",
                    "2 | 10.30 am | 10.45 am | 10.55 am | 11.00 am | 11.15 am",
                    "3 | 1.30 pm | 1.45 pm | 1.55 pm | 2.00 pm | 2.15 pm",
                    "4 | 4.30 pm | 4.45 pm | 4.55 pm | 5.00 pm | 5.15 pm",
                ],
            },
        ],
    },
    {
        label: "January 2027 intake orientation (Foundation & Undergraduate)",
        from: "2027-01-18",
        to: "2027-01-21",
        days: "Monday to Thursday",
        pdfUrl: "https://dgs.kpr.utar.edu.my/documents/14Jan27Orientation_20270118_to_20270121.pdf",
        routes: [
            {
                name: "Stanford, Taman Mahsuri Impian & McDonald's",
                stops: ["Stanford", "Taman Mahsuri Impian", "McDonald's bus stop"],
                trips: [
                    "1 | 8.00 am | 8.10 am | 8.20 am | 8.25 am | 8.40 am",
                    "2 | 9.00 am | - | 9.15 am | 9.20 am | 9.35 am",
                    "3 | 10.35 am | - | 10.50 am | 10.55 am | 11.10 am",
                    "4 | 12.45 pm | 1.00 pm | 1.10 pm | 1.15 pm | 1.30 pm",
                    "5 | 2.15 pm | - | 2.30 pm | 2.35 pm | 2.50 pm",
                    "6 | 3.00 pm | - | 3.25 pm | 3.30 pm | 3.45 pm",
                    "7 | 4.15 pm | 4.30 pm | 4.40 pm | 4.45 pm | 5.00 pm",
                ],
            },
            {
                name: "Champs Elysees, The Trails and Harvard & Cambridge",
                stops: ["Champs Elysees / The Trails", "Harvard & Cambridge"],
                trips: [
                    "1 | 8.10 am | 8.25 am | - | 8.40 am",
                    "2 | 9.00 am | - | 9.15 am | 9.30 am",
                    "3 | 10.00 am | - | 10.15 am | 10.30 am",
                    "4 | 12.15 pm | 12.30 pm | 12.45 pm | 1.00 pm",
                    "5 | 1.45 pm | - | 2.00 pm | 2.15 pm",
                    "6 | 2.45 pm | 3.00 pm | - | 3.15 pm",
                    "7 | 4.15 pm | 4.30 pm | - | 4.45 pm",
                ],
                notes: ["Meadow Park residents can walk to The Trails bus stop."],
            },
            {
                name: "Harvard & Cambridge and Westlake Homes",
                stops: ["Harvard & Cambridge", "Westlake Homes"],
                trips: [
                    "1 | 8.10 am | 8.20 am | - | 8.35 am",
                    "2 | 9.30 am | 9.45 am | - | 10.00 am",
                    "3 | 11.00 am | 11.15 am | - | 11.30 am",
                    "4 | 12.00 pm | 12.15 pm | 12.20 pm | 12.35 pm",
                    "5 | 2.45 pm | 3.00 pm | 3.05 pm | 3.20 pm",
                    "6 | 4.20 pm | 4.35 pm | 4.40 pm | 4.55 pm",
                ],
            },
            {
                name: "Westlake Homes I",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.15 am | 7.25 am | 7.40 am",
                    "2 | 8.00 am | 8.15 am | 8.30 am",
                    "3 | 9.30 am | 9.45 am | 10.00 am",
                    "4 | 11.15 am | 11.30 am | 11.50 am",
                    "5 | 1.30 pm | 1.45 pm | 2.00 pm",
                    "6 | 3.00 pm | 3.15 pm | 3.30 pm",
                    "7 | 4.00 pm | 4.15 pm | 4.30 pm",
                ],
            },
            {
                name: "Westlake Homes II",
                stops: ["Westlake Homes"],
                trips: [
                    "1 | 7.30 am | 7.40 am | 7.55 am",
                    "2 | 8.10 am | 8.25 am | 8.40 am",
                    "3 | 10.30 am | 10.45 am | 11.00 am",
                    "4 | 12.00 pm | 12.15 pm | 12.30 pm",
                    "5 | 2.15 pm | 2.30 pm | 2.45 pm",
                    "6 | 3.30 pm | 3.45 pm | 4.00 pm",
                    "7 | 4.15 pm | 4.30 pm | 4.45 pm",
                    "8 | 5.00 pm | 5.15 pm | 5.30 pm",
                ],
            },
        ],
    },
];

// Mid-term test week (14-21 Dec 2026): the teaching-weeks buses plus extra evening
// trips on some days (06MidTerm PDF; it numbers the trips its own way).
{
    const teaching = PERIODS.find((p) => p.from === "2026-10-26")!;
    const extra: Record<string, string[]> = {
        "Stanford, Taman Mahsuri Impian & McDonald's": ["10; only 2026-12-14 2026-12-15 2026-12-17 | 7.45 pm | 8.00 pm | 8.10 pm | 8.15 pm | 8.30 pm"],
        "Harvard & Cambridge": ["13; only 2026-12-14 2026-12-15 2026-12-16 2026-12-17 2026-12-18 2026-12-21 | 7.45 pm | 8.00 pm | 8.15 pm"],
        "Westlake Homes I": ["12; only 2026-12-14 2026-12-17 | 7.40 pm | 7.55 pm | 8.10 pm"],
        "Westlake Homes II": ["12; only 2026-12-17 | 7.45 pm | 8.00 pm | 8.15 pm"],
        "Westlake Homes III": ["12; only 2026-12-17 | 7.50 pm | 8.05 pm | 8.20 pm"],
    };
    PERIODS.find((p) => p.from === "2026-12-14")!.routes = teaching.routes.map((r) => (extra[r.name] ? { ...r, trips: [...r.trips, ...extra[r.name]] } : r));
}

const FOOTER = `
- Buses leave from Blocks D, G and N (in that order) and come back via N, G and D. "D only" means Block D only.
- Fare: **RM1.00 per trip**. Tickets from DFN; pay with Touch 'n Go, Boost or eWang.
- Times can change without notice and arrivals depend on traffic. Late bus? Call DGS at 05-468 8888 ext 2214.
`.trim();

// ---------------------------------------------------------------------------
// Parsing and dates
// ---------------------------------------------------------------------------

type Trip = { no: string; notFriday: boolean; onlyDates: string[]; notDates: string[]; times: (string | null)[] };

function parseTrip(row: string): Trip {
    const [first, ...cells] = row.split("|").map((c) => c.trim());
    const [rawNo, ...rules] = first.split(";").map((r) => r.trim());
    const datesOf = (kind: string) =>
        rules.filter((r) => r.startsWith(kind + " ")).flatMap((r) => r.slice(kind.length).trim().split(/\s+/));
    return {
        no: rawNo.replace("*", ""),
        notFriday: rawNo.startsWith("*"),
        onlyDates: datesOf("only"),
        notDates: datesOf("not"),
        times: cells.map((c) => (c === "-" ? null : c.replace(/(\d)\.(\d\d)/, "$1:$2"))),
    };
}

/** Does this trip run on that Malaysia date (YYYY-MM-DD, weekday 0 = Sunday)? */
function runsOn(trip: Pick<Trip, "notFriday" | "onlyDates" | "notDates">, date: string, weekday: number): boolean {
    if (trip.notFriday && weekday === 5) return false;
    if (trip.onlyDates.length && !trip.onlyDates.includes(date)) return false;
    return !trip.notDates.includes(date);
}

/** "14, 15 & 17 Dec" */
function shortDates(dates: string[]): string {
    const parts = dates.map((d) => new Date(`${d}T00:00:00Z`));
    const month = parts[parts.length - 1].toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
    const days = parts.map((d) => String(d.getUTCDate()));
    const list = days.length > 1 ? `${days.slice(0, -1).join(", ")} & ${days[days.length - 1]}` : days[0];
    return `${list} ${month}`;
}

/** Minutes after midnight for "7:15 am (D only)". */
function minutesOf(time: string): number {
    const m = /(\d{1,2}):(\d\d)\s*(am|pm)/i.exec(time);
    if (!m) return -1;
    let h = Number(m[1]) % 12;
    if (m[3].toLowerCase() === "pm") h += 12;
    return h * 60 + Number(m[2]);
}

/** Today's date (YYYY-MM-DD), weekday and minutes in Malaysia. */
function malaysiaNow(now: Date) {
    const kl = new Date(now.getTime() + 8 * 60 * 60 * 1000);
    return {
        date: kl.toISOString().slice(0, 10),
        weekday: kl.getUTCDay(), // 0 = Sunday
        minutes: kl.getUTCHours() * 60 + kl.getUTCMinutes(),
    };
}

function formatDate(iso: string): string {
    const d = new Date(`${iso}T00:00:00Z`);
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

const days = (p: Period) => (Date.parse(p.to) - Date.parse(p.from)) / 86_400_000;

/** The period running today (the most specific one if several), else the next one, else null (data has run out). */
export function pickPeriod(now: Date, periods: Period[] = PERIODS): { period: Period; upcoming: boolean } | null {
    const today = malaysiaNow(now).date;
    const current = periods.filter((p) => p.from <= today && today <= p.to).sort((a, b) => days(a) - days(b))[0];
    if (current) return { period: current, upcoming: false };
    const next = periods.filter((p) => p.from > today).sort((a, b) => a.from.localeCompare(b.from))[0];
    return next ? { period: next, upcoming: true } : null;
}

// ---------------------------------------------------------------------------
// Understanding the question
// ---------------------------------------------------------------------------

function normalize(text: string): string {
    return String(text || "")
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^\w\s&]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

const BUS_WORD = /\b(bus|buses|shuttle|bas)\b/;
// Not timetable questions: the knowledge base answers these.
// Booking / renting / chartering a UTAR bus is DGS's booking procedure, not the timetable.
const NOT_SCHEDULE = /\b(pass|passes|ticket|tickets|fare|fares|price|cost|costs|map|complain|complaint|lost|driver|apply|application|parking|book|booking|bookings|reserve|reservation|rent|rental|rentals|renting|hire|hiring|charter|chartered|charge|charges|quotation|sewa)\b/;
const OTHER_CAMPUS = /\b(sungai long|sg long|sl campus|bandar sungai long)\b/;

const STOP_KEYWORDS: [RegExp, Stop][] = [
    [/\bstanford\b/, "Stanford"],
    [/\bmahsuri\b/, "Taman Mahsuri Impian"],
    [/\b(mcdonalds?|mcd|mcds|mekdi)\b/, "McDonald's bus stop"],
    [/\b(champs|elysees|trails|meadow)\b/, "Champs Elysees / The Trails"],
    [/\b(harvard|cambridge)\b/, "Harvard & Cambridge"],
    [/\bwestlake\b/, "Westlake Homes"],
];

const ROMAN: Record<string, string> = { "1": "I", i: "I", "2": "II", ii: "II", "3": "III", iii: "III" };

/**
 * True when a student known to be at Sungai Long (campus setting or earlier in
 * the chat) asks about "the bus" without naming a Kampar stop, so the Kampar
 * timetable would be the wrong answer.
 */
export function meansSungaiLongBus(message: string, history: any[], campus: string | null): boolean {
    if (campus !== "sungai-long") return false;
    const text = normalize(message);
    if (/\b(kampar|kpr)\b/.test(text) || STOP_KEYWORDS.some(([re]) => re.test(text))) return false;
    const last = [...(Array.isArray(history) ? history : [])].reverse().find((h) => h?.role === "model" || h?.role === "assistant");
    const lastText = String(last?.parts?.map((p: any) => p?.text || "").join(" ") || "");
    return BUS_WORD.test(text) && !lastText.includes("Kampar campus bus");
}

/** A bus-timetable question about the Kampar campus. */
export function isBusScheduleQuestion(message: string, history: any[] = []): boolean {
    const text = normalize(message);
    if (!text || OTHER_CAMPUS.test(text) || NOT_SCHEDULE.test(text)) return false;
    if (BUS_WORD.test(text)) return true;
    // Follow-up to a bus answer: "what about westlake?", "route 2".
    const lastAnswer = [...(Array.isArray(history) ? history : [])]
        .reverse()
        .find((h) => h?.role === "model" || h?.role === "assistant");
    const lastText = String(lastAnswer?.parts?.map((p: any) => p?.text || "").join(" ") || "");
    const followsBusAnswer = lastText.includes("Kampar campus bus");
    const namesStopOrRoute = STOP_KEYWORDS.some(([re]) => re.test(text)) || /\broute\s*\d{1,2}\b/.test(text) || /^\d{1,2}$/.test(text);
    return followsBusAnswer && namesStopOrRoute;
}

function findRoutes(text: string, routes: Route[]): Route[] {
    // "route 2" refers to the numbered list in the general answer.
    const numbered = /\broute\s*(\d{1,2})\b/.exec(text) || /^(\d{1,2})$/.exec(text);
    if (numbered) {
        const route = routes[Number(numbered[1]) - 1];
        return route ? [route] : [];
    }
    // "westlake homes 2", "westlake ii"
    const westlake = /\bwestlake(?:\s+homes?)?\s+(iii|ii|i|1|2|3)\b/.exec(text);
    if (westlake) return routes.filter((r) => r.name === `Westlake Homes ${ROMAN[westlake[1]]}`);
    return [];
}

function findStop(text: string): Stop | null {
    const hit = STOP_KEYWORDS.find(([re]) => re.test(text));
    return hit ? hit[1] : null;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function ruleText(trip: Pick<Trip, "notFriday" | "onlyDates" | "notDates">): string {
    const bits = [
        trip.notFriday ? "not Fri" : "",
        trip.onlyDates.length ? `${shortDates(trip.onlyDates)} only` : "",
        trip.notDates.length ? `not ${shortDates(trip.notDates)}` : "",
    ].filter(Boolean);
    return bits.length ? ` (${bits.join(", ")})` : "";
}

function tripLabel(trip: Trip): string {
    return `${trip.no}${ruleText(trip)}`;
}

function routeTable(route: Route): string {
    const head = ["Trip", "Leaves UTAR", ...route.stops, "Back at UTAR"];
    const rows = route.trips.map(parseTrip).map((t) => [tripLabel(t), ...t.times.map((x) => x ?? "–")]);
    return [
        `| ${head.join(" | ")} |`,
        `| ${head.map(() => "---").join(" | ")} |`,
        ...rows.map((r) => `| ${r.join(" | ")} |`),
    ].join("\n");
}

type Departure = { leaves: string; label: string } & Pick<Trip, "notFriday" | "onlyDates" | "notDates">;

function nextDepartureLine(times: Departure[], now: Date, period: Period, upcoming: boolean): string {
    const { date, weekday, minutes } = malaysiaNow(now);
    if (upcoming || ((weekday === 0 || weekday === 6) && !period.weekendService)) return "";
    const next = [...times].sort((a, b) => minutesOf(a.leaves) - minutesOf(b.leaves)).find((t) => minutesOf(t.leaves) > minutes && runsOn(t, date, weekday));
    return next ? `**Next bus from UTAR:** ${next.leaves} (${next.label}).` : "No more buses from UTAR today.";
}

function periodLine(period: Period, upcoming: boolean): string {
    const range = period.from === period.to ? formatDate(period.from) : `${formatDate(period.from)} – ${formatDate(period.to)}`;
    const days = period.days ? `, ${period.days}` : "";
    const line = upcoming
        ? `Today is between schedules. The next one starts on **${formatDate(period.from)}** (${period.label}; ${range}${days}).`
        : `Schedule for **${period.label}** (${range}${days}).`;
    return period.note ? `${line} ${period.note}` : line;
}

function nextPeriodLine(period: Period, periods: Period[], now: Date): string {
    const today = malaysiaNow(now).date;
    const next = periods.filter((p) => p !== period && p.from > today).sort((a, b) => a.from.localeCompare(b.from))[0];
    return next ? `From ${formatDate(next.from)} a different schedule applies (${next.label}); ask again after that date or check the official page.` : "";
}

function links(period: Period): string {
    return `### 🔗 Official Links\n\n- [Schedule PDF](${period.pdfUrl})\n- [DGS Kampar bus services](${BUS_PAGE_URL})`;
}

/**
 * Markdown answer for a Kampar bus-timetable question, or null when the
 * message is not one (the normal pipeline then answers it).
 */
export type LiveBusPdf = { label: string; url: string; from?: string; to?: string };

export function tryBusScheduleReply(
    message: string,
    history: any[] = [],
    now: Date = new Date(),
    periods: Period[] = PERIODS,
    /** The PDFs on the DGS page right now (lib/busLive.ts), used when the stored data has run out. */
    live: LiveBusPdf[] | null = null
): string | null {
    if (!isBusScheduleQuestion(message, history)) return null;

    const picked = pickPeriod(now, periods);
    if (!picked) return liveOnlyReply(now, live);
    const { period, upcoming } = picked;
    const text = normalize(message);
    const routes = findRoutes(text, period.routes);
    const stop = routes.length ? null : findStop(text);
    const parts: string[] = [];

    if (routes.length) {
        const route = routes[0];
        parts.push(periodLine(period, upcoming));
        const trips = route.trips.map(parseTrip).filter((t) => t.times[0]);
        const next = nextDepartureLine(trips.map((t) => ({ ...t, leaves: t.times[0]!, label: `trip ${t.no}` })), now, period, upcoming);
        if (next) parts.push(next);
        parts.push(`### 🚌 Kampar campus bus: ${route.name}`, routeTable(route));
        if (route.notes) parts.push(route.notes.join(" "));
    } else if (stop) {
        // Every bus that serves this stop, across routes, sorted by time.
        const rows = period.routes.flatMap((route) => {
            // A route can pass the same stop twice (out and back); use the first time it stops there.
            const cols = route.stops.flatMap((s, i) => (s === stop ? [i + 1] : []));
            if (!cols.length) return [];
            return route.trips.map(parseTrip).flatMap((t) => {
                const atStop = cols.map((c) => t.times[c]).find(Boolean);
                if (!atStop) return [];
                return [{ leaves: t.times[0]!, atStop, back: t.times[t.times.length - 1] ?? "–", route: route.name, notFriday: t.notFriday, onlyDates: t.onlyDates, notDates: t.notDates }];
            });
        }).sort((a, b) => minutesOf(a.leaves) - minutesOf(b.leaves));

        parts.push(periodLine(period, upcoming));
        const next = nextDepartureLine(rows.map((r) => ({ ...r, label: r.route })), now, period, upcoming);
        if (next) parts.push(next);
        parts.push(`### 🚌 Kampar campus bus to ${stop}`);
        parts.push(
            [
                `| Leaves UTAR | At ${stop} | Back at UTAR | Route |`,
                "| --- | --- | --- | --- |",
                ...rows.map((r) => `| ${r.leaves}${ruleText(r)} | ${r.atStop} | ${r.back} | ${r.route} |`),
            ].join("\n")
        );
        if (stop === "Champs Elysees / The Trails") parts.push("Meadow Park residents can walk to The Trails bus stop.");
    } else {
        parts.push(periodLine(period, upcoming), `### 🚌 Kampar campus bus routes`);
        parts.push(
            period.routes
                .map((route, i) => {
                    const trips = route.trips.map(parseTrip);
                    return `${i + 1}. **${route.name}**: ${trips.length} trips, first bus ${trips[0].times[0]}, last bus ${trips[trips.length - 1].times[0]}`;
                })
                .join("\n")
        );
        parts.push(`Tell me your stop (e.g. "bus to Westlake Homes") or a route number (e.g. "route 2") and I'll show the full timetable.`);
    }

    const after = nextPeriodLine(period, periods, now);
    parts.push("### ℹ️ Good to know");
    if (after) parts.push(after);
    parts.push(FOOTER, links(period));
    return parts.join("\n\n");
}

/**
 * No stored timetable covers today: link the official PDFs from the DGS page,
 * the one covering today first, instead of showing old times.
 */
function liveOnlyReply(now: Date, live: LiveBusPdf[] | null): string {
    const today = malaysiaNow(now).date;
    const pdfs = (live || []).filter((p) => !p.to || p.to >= today);
    const current = pdfs.filter((p) => p.from && p.to && p.from <= today && today <= p.to);
    const later = pdfs.filter((p) => !current.includes(p));
    const parts: string[] = [];
    if (current.length) {
        parts.push("Here's the Kampar campus bus timetable for today, straight from the Department of General Services (DGS):");
        parts.push(current.map((p) => `- 🚌 **[${p.label}](${p.url})**`).join("\n"));
        if (later.length) parts.push("Other timetables on the DGS page:\n" + later.map((p) => `- [${p.label}](${p.url})`).join("\n"));
    } else if (later.length) {
        parts.push("I couldn't find a Kampar campus bus timetable for today. These are the timetables the Department of General Services (DGS) has published:");
        parts.push(later.map((p) => `- [${p.label}](${p.url})`).join("\n"));
    } else {
        parts.push("I don't have the current Kampar campus bus schedule yet. The timetable changes every few weeks, so please check the official page for the latest version.");
    }
    parts.push(`- [DGS Kampar bus services](${BUS_PAGE_URL})`);
    parts.push("Late bus or a question? Call DGS at 05-468 8888 ext 2214.");
    return parts.join("\n\n");
}

/** The last date the stored timetables cover (for the reminder email). */
export function lastStoredDate(periods: Period[] = PERIODS): string {
    return periods.map((p) => p.to).sort().slice(-1)[0] ?? "";
}

/** Days from today (Malaysia) until the stored timetables run out; negative once they have. */
export function daysOfDataLeft(now: Date, periods: Period[] = PERIODS): number {
    const today = malaysiaNow(now).date;
    return Math.round((Date.parse(lastStoredDate(periods)) - Date.parse(today)) / 86_400_000);
}
