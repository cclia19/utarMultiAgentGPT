import { test } from "node:test";
import assert from "node:assert/strict";

const { tryBusScheduleReply, isBusScheduleQuestion, pickPeriod, PERIODS, BUS_PAGE_URL, daysOfDataLeft, lastStoredDate } = await import("./busSchedule.ts");

// Malaysia is UTC+8: 03:00Z is 11:00 in Kampar.
const SAT_10_OCT = new Date("2026-10-10T04:00:00Z");
const WED_14_OCT_11AM = new Date("2026-10-14T03:00:00Z");
const FRI_30_OCT_1130 = new Date("2026-10-30T03:30:00Z");
const AFTER_DATA = new Date("2027-01-25T03:00:00Z");

const toMinutes = (t: string) => {
    const m = /(\d{1,2})\.(\d\d)\s*(am|pm)/.exec(t)!;
    return (Number(m[1]) % 12 + (m[3] === "pm" ? 12 : 0)) * 60 + Number(m[2]);
};

test("every trip row has one cell per stop and times that run forward", () => {
    for (const period of PERIODS) {
        assert.ok(period.from <= period.to, period.label);
        for (const route of period.routes) {
            let lastLeave = -1;
            for (const row of route.trips) {
                const [no, ...cells] = row.split("|").map((c: string) => c.trim());
                assert.match(no, /^\*?\d{1,2}(; (only|not)( \d{4}-\d\d-\d\d)+)*$/, `${route.name}: ${row}`);
                for (const d of no.match(/\d{4}-\d\d-\d\d/g) || []) assert.ok(period.from <= d && d <= period.to, `${route.name}: date ${d} outside ${period.label}`);
                assert.equal(cells.length, route.stops.length + 2, `${route.name}: ${row}`);
                const times = cells.filter((c: string) => c !== "-").map(toMinutes);
                assert.ok(times.every((t: number) => t >= 0), `${route.name}: ${row}`);
                for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1], `${route.name}: ${row}`);
                assert.ok(times[0] > lastLeave, `${route.name}: departures out of order at ${row}`);
                lastLeave = times[0];
            }
        }
    }
});

test("the schedule shown follows today's date in Malaysia", () => {
    assert.deepEqual(pickPeriod(SAT_10_OCT)?.upcoming, true);
    assert.equal(pickPeriod(SAT_10_OCT)?.period.from, "2026-10-12");
    assert.equal(pickPeriod(WED_14_OCT_11AM)?.period.from, "2026-10-12");
    assert.equal(pickPeriod(new Date("2026-10-25T04:00:00Z"))?.period.from, "2026-10-26");
    assert.equal(pickPeriod(FRI_30_OCT_1130)?.period.from, "2026-10-26");
    // 23 Oct 23:30 in Kampar is still the first period although it is 15:30Z.
    assert.equal(pickPeriod(new Date("2026-10-23T15:30:00Z"))?.period.from, "2026-10-12");
    assert.equal(pickPeriod(AFTER_DATA), null);
});

test("a general question lists the routes", () => {
    const reply = tryBusScheduleReply("bus schedule", [], WED_14_OCT_11AM)!;
    assert.match(reply, /Kampar campus bus routes/);
    assert.match(reply, /1\. \*\*Stanford, Taman Mahsuri Impian & McDonald's\*\*/);
    assert.match(reply, /Westlake Homes II/);
    assert.match(reply, /RM1\.00 per trip/);
});

test("a stop gets one table of every bus serving it, sorted, with the next bus", () => {
    const reply = tryBusScheduleReply("what time is the bus to westlake?", [], WED_14_OCT_11AM)!;
    assert.match(reply, /\| Leaves UTAR \| At Westlake Homes \| Back at UTAR \| Route \|/);
    assert.match(reply, /\*\*Next bus from UTAR:\*\* 11:15 am \(Westlake Homes II\)/);
    assert.ok(reply.indexOf("| 7:00 am (D only)") < reply.indexOf("| 6:30 pm"));
    assert.doesNotMatch(reply, /Harvard & Cambridge \|/);
});

test("Friday skips the trips that do not run on Fridays", () => {
    // 11:30 on Friday: trip 6 of Harvard & Cambridge and Westlake Homes (1:40 pm) is not on Fridays.
    const reply = tryBusScheduleReply("bus to harvard", [], FRI_30_OCT_1130)!;
    assert.match(reply, /teaching weeks/);
    assert.match(reply, /\*\*Next bus from UTAR:\*\* 11:40 am/);
    const fri = tryBusScheduleReply("bus to harvard", [], new Date("2026-10-30T04:15:00Z"))!; // 12:15
    assert.match(fri, /\*\*Next bus from UTAR:\*\* 2:20 pm \(Harvard & Cambridge\)/);
});

test("a named route gets its own table", () => {
    const reply = tryBusScheduleReply("westlake homes 2 bus", [], WED_14_OCT_11AM)!;
    assert.match(reply, /Kampar campus bus: Westlake Homes II/);
    assert.match(reply, /\| Trip \| Leaves UTAR \| Westlake Homes \| Back at UTAR \|/);
    assert.match(reply, /\| 6 \(not Fri\) \| 1:15 pm \| 1:30 pm \| 1:50 pm \|/);
});

test("follow-ups after a bus answer work without saying 'bus'", () => {
    const first = tryBusScheduleReply("bus schedule", [], WED_14_OCT_11AM)!;
    const history = [
        { role: "user", parts: [{ text: "bus schedule" }] },
        { role: "model", parts: [{ text: first }] },
        { role: "user", parts: [{ text: "route 2" }] },
    ];
    assert.match(tryBusScheduleReply("route 2", history, WED_14_OCT_11AM)!, /Taman Mahsuri Impian, Champs Elysees & The Trails/);
    assert.match(tryBusScheduleReply("what about stanford?", history, WED_14_OCT_11AM)!, /bus to Stanford/);
    // Without a bus answer before it, "route 2" is not a bus question.
    assert.equal(tryBusScheduleReply("route 2", [], WED_14_OCT_11AM), null);
});

test("between schedules, the next one is shown with its start date", () => {
    const reply = tryBusScheduleReply("bus schedule", [], SAT_10_OCT)!;
    assert.match(reply, /Today is between schedules\. The next one starts on \*\*Mon, 12 Oct 2026\*\*/);
    assert.doesNotMatch(reply, /Next bus from UTAR/);
});

test("after the last schedule ends, no old times are shown", () => {
    const reply = tryBusScheduleReply("bus schedule", [], AFTER_DATA)!;
    assert.match(reply, /don't have the current Kampar campus bus schedule/);
    assert.ok(reply.includes(BUS_PAGE_URL));
    assert.doesNotMatch(reply, /\d:\d\d [ap]m/);
});

test("bus passes, fares, other campuses and non-bus questions go to the normal pipeline", () => {
    for (const q of [
        "how do I buy a bus pass",
        "bus ticket price",
        "is there a bus in Sungai Long campus",
        "where is the bus route map",
        "I want to complain about the bus driver",
        "where is Westlake Homes",
        "how to get to stanford",
    ]) {
        assert.equal(isBusScheduleQuestion(q), false, q);
    }
});

test("booking, renting or chartering a UTAR bus is not a timetable question", () => {
    for (const q of [
        "What are the rental charges for UTAR buses?",
        "How do I book a UTAR bus for a trip?",
        "can we hire the university bus for our club event",
        "charter bus from utar kampar",
    ]) assert.equal(isBusScheduleQuestion(q), false, q);
    assert.equal(isBusScheduleQuestion("bus to westlake"), true);
});

// ---- December 2026 / January 2027 timetables (PDFs updated 30.09 to 09.12.2026) ----

const at = (iso: string) => new Date(iso); // give times in UTC: Kampar is +8

test("each date gets the right timetable, the most specific one first", () => {
    const label = (iso: string) => pickPeriod(at(iso))?.period.label;
    assert.match(label("2026-12-11T03:00:00Z")!, /teaching weeks$/); // "until further notice", not the file name's 13 Dec
    assert.match(label("2026-12-17T03:00:00Z")!, /mid-term/);
    assert.match(label("2026-12-19T03:00:00Z")!, /examination day/); // Saturday exam day beats the mid-term week
    assert.match(label("2026-12-22T03:00:00Z")!, /teaching weeks$/);
    assert.equal(pickPeriod(at("2026-12-24T03:00:00Z"))?.period.from, "2026-12-23");
    assert.equal(pickPeriod(at("2027-01-01T03:00:00Z"))?.period.from, "2027-01-04");
    assert.equal(pickPeriod(at("2027-01-01T03:00:00Z"))?.upcoming, true);
    assert.match(label("2027-01-06T03:00:00Z")!, /Foundation .* examination week/);
    assert.match(label("2027-01-13T03:00:00Z")!, /trimester break/);
    assert.match(label("2027-01-19T03:00:00Z")!, /orientation/);
});

test("mid-term extra trips only count on their dates", () => {
    // Thu 17 Dec, 7.00 pm: the extra Westlake Homes I trip at 7.40 pm runs (14 & 17 Dec only).
    const thu = tryBusScheduleReply("bus to westlake", [], at("2026-12-17T11:00:00Z"))!;
    assert.match(thu, /\*\*Next bus from UTAR:\*\* 7:40 pm \(Westlake Homes I\)/);
    assert.match(thu, /7:40 pm \(14 & 17 Dec only\)/);
    // Wed 16 Dec, 7.00 pm: none of the Westlake extras run; the next bus is 8.15 pm.
    const wed = tryBusScheduleReply("bus to westlake", [], at("2026-12-16T11:00:00Z"))!;
    assert.match(wed, /\*\*Next bus from UTAR:\*\* 8:15 pm \(Harvard & Cambridge and Westlake Homes\)/);
});

test("the Saturday exam day shows a next bus; an ordinary Sunday does not", () => {
    const sat = tryBusScheduleReply("bus to stanford", [], at("2026-12-19T02:00:00Z"))!; // 10.00 am
    assert.match(sat, /Degree examination day/);
    assert.match(sat, /Blocks D and G only/);
    assert.match(sat, /\*\*Next bus from UTAR:\*\* 12:20 pm \(from G-D\)/); // the 11.45 am bus skips Stanford
    const sun = tryBusScheduleReply("bus to stanford", [], at("2026-12-20T02:00:00Z"))!;
    assert.doesNotMatch(sun, /Next bus from UTAR/);
});

test("Foundation exam week: afternoon trips do not run on Friday 8 Jan", () => {
    const fri = tryBusScheduleReply("bus to stanford", [], at("2027-01-08T06:00:00Z"))!; // 2.00 pm
    assert.match(fri, /No more buses from UTAR today\./);
    const mon = tryBusScheduleReply("bus to stanford", [], at("2027-01-04T10:00:00Z"))!; // 6.00 pm
    assert.match(mon, /\*\*Next bus from UTAR:\*\* 7:20 pm/);
    const wed = tryBusScheduleReply("bus to stanford", [], at("2027-01-06T10:00:00Z"))!; // 6.00 pm, trip 6 only 4-5 Jan
    assert.match(wed, /No more buses from UTAR today\./);
});

test("a route that passes Westlake Homes twice uses the first time it stops there", () => {
    const reply = tryBusScheduleReply("bus to westlake", [], at("2027-01-05T01:00:00Z"))!;
    assert.match(reply, /\| 11:15 am \| 11:30 am \| 11:50 am \| Harvard & Cambridge and Westlake Homes \|/);
    assert.match(reply, /\| 7:25 am \(D only\) \| 7:40 am \| 7:55 am \| Harvard & Cambridge and Westlake Homes \|/);
});

test("when the stored timetables run out, today's PDF from the DGS page is linked first", () => {
    const live = [
        { label: "Week 2 schedule", url: "https://dgs.kpr.utar.edu.my/documents/a.pdf", from: "2027-01-25", to: "2027-01-29" },
        { label: "Old schedule", url: "https://dgs.kpr.utar.edu.my/documents/old.pdf", from: "2026-10-26", to: "2026-12-13" },
        { label: "Next week", url: "https://dgs.kpr.utar.edu.my/documents/b.pdf", from: "2027-02-01", to: "2027-02-05" },
    ];
    const reply = tryBusScheduleReply("bus schedule", [], AFTER_DATA, PERIODS, live)!;
    assert.match(reply, /timetable for today/);
    assert.ok(reply.indexOf("Week 2 schedule") < reply.indexOf("Next week"));
    assert.doesNotMatch(reply, /Old schedule/);
    assert.doesNotMatch(reply, /\d:\d\d [ap]m/);
});

test("days of stored data left, for the reminder email", () => {
    assert.equal(lastStoredDate(), "2027-01-21");
    assert.equal(daysOfDataLeft(at("2027-01-16T03:00:00Z")), 5);
    assert.ok(daysOfDataLeft(AFTER_DATA) < 0);
});

test("a Sungai Long student asking for 'the bus' is not given Kampar's timetable", async () => {
    const { meansSungaiLongBus } = await import("./busSchedule.ts");
    assert.equal(meansSungaiLongBus("bus schedule", [], "sungai-long"), true);
    assert.equal(meansSungaiLongBus("Bus to Westlake Homes", [], "sungai-long"), false);
    assert.equal(meansSungaiLongBus("kampar bus schedule", [], "sungai-long"), false);
    assert.equal(meansSungaiLongBus("bus schedule", [], "kampar"), false);
    assert.equal(meansSungaiLongBus("bus schedule", [], null), false);
});
