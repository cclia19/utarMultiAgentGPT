import { test } from "node:test";
import assert from "node:assert/strict";

const { admitsMissingAnswer, kbAnswerHasGap, isWeakWebAnswer, onlyRedirects, isMapsSearchLink } = await import("./answerGaps.ts");

test("the Master in Data Science fee answer (21 Oct 2026) is a gap worth a web search", () => {
    const answer =
        "The provided information details recurring fees per year, charged after the minimum study duration based on the course structure. The full tuition fees for the Master in Data Science programme are not specified in the available documents.";
    assert.equal(admitsMissingAnswer(answer), true);
    assert.equal(kbAnswerHasGap(answer), true);
});

test("other explicit admissions are gaps", () => {
    for (const a of [
        "The retrieved documents do not include the application deadline for this intake.",
        "The documents don't specify the hostel fee for Sungai Long.",
        "The exam date is not stated in the provided information.",
        "There is no information on the Master of Architecture fee in the available records.",
        "The dean's name is not mentioned in the handbook.",
    ]) {
        assert.equal(admitsMissingAnswer(a), true, a);
    }
});

test("complete answers and ordinary negatives are not gaps (no needless web search)", () => {
    for (const a of [
        "The October 2026 trimester starts on 26 October 2026 for Kampar and 27 October 2026 for Sungai Long.",
        "Hostel fees are not included in the tuition fee; pay them separately to DSA.",
        "Students are not allowed to bring food into the library.",
        "This scholarship is not available to postgraduate students.",
        "The fee is RM 38,000 for the whole programme. Recurring fees are not charged after the minimum study duration.",
        "If your name is not listed in the results, contact DEAS.",
    ]) {
        assert.equal(admitsMissingAnswer(a), false, a);
    }
});

test("a long, substantive answer with a small note keeps the knowledge base", () => {
    const long = "### Programme structure\n" + "- Course details and credit hours for each trimester.\n".repeat(30) + "The elective list for 2027 is not specified in the available documents.";
    assert.equal(admitsMissingAnswer(long), true);
    assert.equal(kbAnswerHasGap(long), false);
});

test("the web fallback's own not-found replies are recognised", () => {
    assert.equal(isWeakWebAnswer("I couldn’t verify this from public UTAR information yet. 🔎"), true);
    assert.equal(isWeakWebAnswer("I’m having trouble checking official UTAR public sources right now. 🔎"), true);
    assert.equal(isWeakWebAnswer("The Master in Data Science fee is RM 38,000."), false);
});

test("a short answer that only points to a handbook is a gap (21 Oct 2026, FICT lab location)", () => {
    const a = 'For specific locations within the campus, you may refer to the "Maps of Faculty" section in the UTAR FICT Handbook 2026, which includes ground and first-floor map layouts.';
    assert.equal(onlyRedirects(a), true);
    assert.equal(kbAnswerHasGap(a), true);
    assert.equal(onlyRedirects("Please refer to the DSA website for the hostel application form."), true);
});

test("a real answer that also mentions a document is not a redirect", () => {
    const a = "The Networking Lab is in Block N, Level 1, Room N101 (Kampar). " + "It has 40 workstations and opens 8 am to 6 pm on weekdays. ".repeat(8) + "You may refer to the FICT Handbook for the floor map.";
    assert.equal(onlyRedirects(a), false);
    assert.equal(onlyRedirects("The lab is in Block N, Room N101."), false);
});

test("only Google Maps search links are allowed through", () => {
    assert.equal(isMapsSearchLink("https://www.google.com/maps/search/?api=1&query=Block+N+UTAR+Kampar+Campus"), true);
    assert.equal(isMapsSearchLink("https://maps.google.com/?q=somewhere"), false);
    assert.equal(isMapsSearchLink("https://evil.example.com/maps/search/?api=1&query=x"), false);
});

test("source talk is dropped from Chinese and Malay answers", async () => {
    const { stripSourceTalk } = await import("./answerGaps.ts");
    assert.equal(
        stripSourceTalk("虽然文件中没有明确说明豁免/内部学分转移表格的获取地点，但通常这类表格可以从学院总办公室获取。"),
        "通常这类表格可以从学院总办公室获取。"
    );
    assert.equal(stripSourceTalk("Walaupun dokumen tidak menyatakan lokasi borang, anda boleh mendapatkannya di Pejabat Am."), "anda boleh mendapatkannya di Pejabat Am.");
    assert.equal(stripSourceTalk("The fee is not specified in the available documents."), "The fee is not specified in the available documents.");
});

test("an answer starts with what is true, not with what is missing", async () => {
    const { dropOpeningGap } = await import("./answerGaps.ts");
    const body = "UTAR has no on-campus hostels. Students rent nearby accommodation listed by the Department of Student Affairs, for example Danish House (Westlake Homes), 1 km from Kampar Campus.";
    assert.equal(dropOpeningGap("Based on the available information, there are no details on how to apply for UTAR-provided hostel accommodation. " + body), body);
    // Nothing useful after it: keep it (the gap check and web search rely on it).
    assert.equal(dropOpeningGap("Based on the available information, there are no details on this. Contact DSA."), "Based on the available information, there are no details on this. Contact DSA.");
});

test("a written-out search call is not an answer", async () => {
    const { isToolCallLeak } = await import("./answerGaps.ts");
    assert.equal(isToolCallLeak("sub_task:local_search{query:borrow filming equipment university}"), true);
    assert.equal(isToolCallLeak("tool_code\nprint(file_search(query='equipment loan'))"), true);
    assert.equal(isToolCallLeak("You can borrow filming equipment from the Faculty of Creative Industries."), false);
    assert.equal(isToolCallLeak(""), false);
});

test("reference markers are removed, links kept", async () => {
    const { stripCitationMarkers } = await import("./answerGaps.ts");
    assert.equal(stripCitationMarkers("Submit the form [4.3, 5.1]. Phone bookings are not accepted [4.3]."), "Submit the form. Phone bookings are not accepted.");
    assert.equal(stripCitationMarkers("See [2](https://utar.edu.my) and step [1]"), "See [2](https://utar.edu.my) and step");
    assert.equal(stripCitationMarkers("Website: [DGS](https://dgs.kpr.utar.edu.my/) [- Destination]"), "Website: [DGS](https://dgs.kpr.utar.edu.my/)");
    assert.equal(stripCitationMarkers("- [Form](https://x.y/a.pdf)"), "- [Form](https://x.y/a.pdf)");
});

test("the Next step label follows the answer's language", async () => {
    const { localiseNextStep } = await import("./answerGaps.ts");
    assert.match(localiseNextStep("大学借用拍摄器材通常需要通过所属学院或实验室进行申请，请向学院办公室查询具体的表格与审批流程。\n\n**Next step:** 请前往学院办公室。"), /\*\*下一步：\*\* 请前往/);
    assert.match(localiseNextStep("Pelajar boleh memohon melalui DSA dan sila rujuk pensyarah anda untuk pengesahan atau bantuan yang lain.\n\n**Next step:** Rujuk DSA."), /\*\*Langkah seterusnya:\*\* Rujuk/);
    assert.match(localiseNextStep("Submit the booking form to DGS.\n\n**Next step:** Visit the DGS office."), /\*\*Next step:\*\* Visit/);
});

test("official links go into one section, never two", async () => {
    const { mergeOfficialLinks } = await import("./answerGaps.ts");
    const fegt = { title: "FEGT", uri: "https://fegt.utar.edu.my/" };
    const cv = { title: "utar.edu.my", uri: "http://www2.utar.edu.my/cv/index.jsp?cv=x" };
    assert.equal(mergeOfficialLinks("Answer.", [fegt]), "Answer.\n\n### 🔗 Official Links\n\n- [FEGT](https://fegt.utar.edu.my/)");
    const own = "Answer.\n\n### 🔗 Official Links\n- [FEGT Official Website](https://fegt.utar.edu.my/)";
    const out = mergeOfficialLinks(own, [fegt, cv]);
    assert.equal((out.match(/Official Links/g) || []).length, 1);
    assert.equal((out.match(/fegt\.utar/g) || []).length, 1, "a link already listed is not added again");
    assert.match(out, /cv=x/);
    const twice = "Answer.\n\n### 🔗 Official Links\n- [A](https://a.utar.edu.my/)\n### 🔗 Official Links\n- [B](https://b.utar.edu.my/)";
    assert.equal((mergeOfficialLinks(twice, []).match(/Official Links/g) || []).length, 1);
    assert.equal(mergeOfficialLinks("Answer.\n\n### 🔗 Official Links\n- [A](https://a.utar.edu.my/)\n\n**Next step:** go", [cv]).split("Official Links")[1].includes("cv=x"), true);
});
