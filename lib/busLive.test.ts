import { test } from "node:test";
import assert from "node:assert/strict";

const { parseBusPdfLinks, busDataReminder } = await import("./busLive.ts");

// Trimmed from https://dgs.kpr.utar.edu.my/Bus_Service.php (17 Dec 2026).
const PAGE = `
<a href="https://dgs.kpr.utar.edu.my/documents/03Oct26_TW_20261026_to_20261213.pdf"><span>October 2026 Trimester Teaching Weeks effective from</span> <span>26 Oct 2026 until 22 Oct 2026</span></a>
<a href="https://dgs.kpr.utar.edu.my/documents/03Oct26_TW_20261026_to_20261213.pdf"><img src="x.png"></a>
<a href="documents/06MidTerm_20261214_to_20261221.pdf">Additional Trips for Mid-Term Test from <b>14-21 Dec 2026</b></a>
<a href="https://dgs.kpr.utar.edu.my/documents/07ExamAddTrip_20261219_Sat.pdf">October 2026 Trimester Degree Examination Day on 19/12/2026 (Saturday)</a>
<a href="https://dgs.kpr.utar.edu.my/documents/11FoundationExamWeek_20270104_to_202670108.pdf">Foundation October 2026 Trimester Examination Week effective from 4-8 January 2027 (Monday to Friday)</a>
<a href="https://dgs.kpr.utar.edu.my/documents/14Jan27Orientation_20270118_to_20270121.pdf">Orientation January 2027 Intake Foundation &amp; Undergraduate Programmes 18-21 January 2027</a>
<a href="https://dgs.kpr.utar.edu.my/documents/Monthly_Bus_Pass_Announcement.pdf">Read More</a>
`;

test("timetable PDFs are read from the DGS page with their dates", () => {
    const pdfs = parseBusPdfLinks(PAGE);
    assert.equal(pdfs.length, 5, "duplicates and 'Read More' links are skipped");
    const by = (part: string) => pdfs.find((p: any) => p.url.includes(part))!;
    assert.deepEqual([by("03Oct26").from, by("03Oct26").to], ["2026-10-26", "2026-12-13"]); // file name beats the typo in the text
    assert.equal(by("06MidTerm").url, "https://dgs.kpr.utar.edu.my/documents/06MidTerm_20261214_to_20261221.pdf"); // relative link made absolute
    assert.deepEqual([by("07Exam").from, by("07Exam").to], ["2026-12-19", "2026-12-19"]);
    assert.deepEqual([by("11Foundation").from, by("11Foundation").to], ["2027-01-04", "2027-01-08"]); // broken file name: dates from the text
    assert.match(by("14Jan27").label, /Foundation & Undergraduate/);
});

test("the reminder starts 5 days before the stored timetables run out", () => {
    assert.equal(busDataReminder(new Date("2027-01-10T03:00:00Z")), null);
    assert.match(busDataReminder(new Date("2027-01-16T03:00:00Z"))!.subject, /run out in 5 days \(2027-01-21\)/);
    assert.match(busDataReminder(new Date("2027-01-25T03:00:00Z"))!.subject, /ran out on 2027-01-21/);
    assert.match(busDataReminder(new Date("2027-01-25T03:00:00Z"))!.text, /lib\/busSchedule\.ts/);
});
