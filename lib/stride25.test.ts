import { test } from "node:test";
import assert from "node:assert/strict";

const { isStride25Overview, stride25Reply } = await import("./stride25.ts");

test("STRIDE25 overview questions get the fixed reply; detailed ones go to the knowledge base", () => {
    for (const q of ["Tell me more about UTAR STRIDE25", "what is stride25?", "STRIDE25", "utar stride 25", "Ceritakan tentang UTAR STRIDE25", "介绍一下 UTAR STRIDE25", "STRIDE25是什么"]) {
        assert.equal(isStride25Overview(q), true, q);
    }
    for (const q of ["can I use a smartwatch for STRIDE25?", "how do I register for STRIDE25?", "when is the exam", "Can my family join STRIDE25?"]) {
        assert.equal(isStride25Overview(q), false, q);
    }
});

test("the reply has the dates, fee, registration link and contacts in every language", () => {
    for (const lang of ["en", "ms", "zh"]) {
        const r = stride25Reply(lang, new Date("2026-12-10T04:00:00Z"));
        for (const must of ["2027", "RM25", "https://forms.gle/1foTPae7sVoUeGnp7", "ussrc.kpr@utar.edu.my", "ussrc.sl@utar.edu.my", "125,000", "2.5"]) assert.ok(r.includes(must), `${lang}: ${must}`);
    }
});

test("STRIDE25 follows the calendar: open, late, over", async () => {
    const { stride25Phase, stride25FollowUps } = await import("./stride25.ts");
    assert.equal(stride25Phase(new Date("2026-12-27T15:59:00Z")), "open");
    assert.equal(stride25Phase(new Date("2026-12-27T16:01:00Z")), "late", "28 Dec in Malaysia");
    assert.equal(stride25Phase(new Date("2027-01-30T10:00:00Z")), "late");
    assert.equal(stride25Phase(new Date("2027-01-31T10:00:00Z")), "over");
    for (const lang of ["en", "ms", "zh"]) {
        const late = stride25Reply(lang, new Date("2027-01-12T04:00:00Z"));
        assert.ok(late.includes("Grand Finale Package"), lang);
        assert.ok(!late.includes("https://forms.gle/"), `${lang}: no closed registration link`);
        assert.ok(stride25Reply(lang, new Date("2027-02-02T04:00:00Z")).startsWith("> "), lang);
        assert.equal(stride25FollowUps(lang, new Date("2027-01-12T04:00:00Z")).length, 2);
    }
});
