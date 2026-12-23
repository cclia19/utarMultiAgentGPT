import { test } from "node:test";
import assert from "node:assert/strict";
const { fixHotlines, fixPortalLinks, hideKbTalk } = await import("./verifiedFacts.ts");

test("a Sungai Long answer never carries Kampar's security hotline, and the other way round", () => {
    assert.match(fixHotlines("DSS Sungai Long Campus hotline at **016-2100863**."), /016-2100861/);
    assert.match(fixHotlines("DSS Kampar hotline: (+6016) - 2100 861"), /2100 863/);
    assert.match(fixHotlines("Call DSS at 016-210 0863 now.", "dss-sungai-long"), /016-210 0861/);
    assert.equal(fixHotlines("Sungai Long: [016-210 0863](tel:+60162100863)"), "Sungai Long: [016-210 0861](tel:+60162100861)");
    const both = "- **Kampar Campus DSS Hotline:** 016-210 0863\n- **Sungai Long Campus DSS Hotline:** 016-210 0861";
    assert.equal(fixHotlines(both, "dss-kampar"), both, "correct pair untouched");
    const swapped = "- Kampar: 016-210 0861\n- Sungai Long: 016-210 0863";
    assert.equal(fixHotlines(swapped), "- Kampar: 016-210 0863\n- Sungai Long: 016-210 0861");
    const oneLine = "Kampar 016-210 0863, Sungai Long 016-210 0861";
    assert.equal(fixHotlines(oneLine), oneLine);
});

test("made-up portal addresses become the real one", () => {
    assert.equal(fixPortalLinks("[P](https://portal.univ.utar.edu.my/) https://portal.portal.utar.edu.my/"), "[P](https://portal.utar.edu.my/) https://portal.utar.edu.my/");
    assert.equal(fixPortalLinks("https://portal.utar.edu.my/x"), "https://portal.utar.edu.my/x");
});

test("KB Block at Sungai Long stays; knowledge-base talk goes", () => {
    for (const s of ["basements of both the KA and KB blocks", "Room KB513, Level 5, KB Block", "in the KA or KB Block", "the KB Block", "KB006", "Go to KB, Level 5", "query=Block+KB,+UTAR", "KA Block and KB."]) assert.equal(hideKbTalk(s), s);
    assert.equal(hideKbTalk("According to the KB, fees vary"), "According to the available information, fees vary");
    assert.equal(hideKbTalk("from KB documents"), "from available information");
    assert.equal(hideKbTalk("our knowledge base"), "our available information");
});

test("the October 2026 undergraduate date always covers both campuses", async () => {
    const { addSungaiLongStart, fixModelSlips } = await import("./verifiedFacts.ts");
    assert.equal(addSungaiLongStart("- **Undergraduate:** 26 October 2026"), "- **Undergraduate:** 26 October 2026 (Kampar) / 27 October 2026 (Sungai Long)");
    assert.equal(addSungaiLongStart("- **Program Pra-Siswazah (Undergraduate):** Bermula pada **26 Oktober 2026**."), "- **Program Pra-Siswazah (Undergraduate):** Bermula pada **26 Oktober 2026** (Kampar) / **27 Oktober 2026** (Sungai Long).");
    assert.match(addSungaiLongStart("- **本科课程：** **2026年10月26日**"), /26日\*\*（金宝）\/ \*\*2026年10月27日/);
    const ok = "- **Undergraduate:** 26 October 2026 (Kampar) / 27 October 2026 (Sungai Long)";
    assert.equal(addSungaiLongStart(ok), ok);
    assert.equal(addSungaiLongStart("Undergraduate at Kampar: 26 October 2026", "kampar"), "Undergraduate at Kampar: 26 October 2026");
    assert.equal(addSungaiLongStart("The library closes on 26 October 2026"), "The library closes on 26 October 2026");
    assert.equal(fixModelSlips("untuk bantuan [WHO TO CONTACT]. ok"), "untuk bantuan. ok");
    assert.equal(fixModelSlips("本科课程 (Undergraduate Programme^)：x^2"), "本科课程 (Undergraduate Programme)：x^2");
});
