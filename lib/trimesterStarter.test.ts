import { test } from "node:test";
import assert from "node:assert/strict";
import { fillTrimester, trimesterLabel, upcomingIntake } from "./trimesterStarter.ts";
import { STRINGS } from "./i18n.ts";

const at = (iso: string) => new Date(iso);

test("upcoming intake moves through January, June and October", () => {
    assert.deepEqual(upcomingIntake(at("2026-12-22T04:00:00Z")), { year: 2027, month: 1 });
    assert.deepEqual(upcomingIntake(at("2027-01-20T04:00:00Z")), { year: 2027, month: 1 });
    assert.deepEqual(upcomingIntake(at("2027-02-03T04:00:00Z")), { year: 2027, month: 6 });
    assert.deepEqual(upcomingIntake(at("2027-06-15T04:00:00Z")), { year: 2027, month: 6 });
    assert.deepEqual(upcomingIntake(at("2027-07-01T04:00:00Z")), { year: 2027, month: 10 });
    assert.deepEqual(upcomingIntake(at("2027-10-30T04:00:00Z")), { year: 2027, month: 10 });
    assert.deepEqual(upcomingIntake(at("2027-11-02T04:00:00Z")), { year: 2028, month: 1 });
});

test("uses Malaysia time at the month boundary", () => {
    // 31 Oct 17:00 UTC is already 1 Nov in Malaysia.
    assert.deepEqual(upcomingIntake(at("2027-10-31T17:00:00Z")), { year: 2028, month: 1 });
});

test("labels in each language", () => {
    const now = at("2026-12-22T04:00:00Z");
    assert.equal(trimesterLabel("en", now), "January 2027");
    assert.equal(trimesterLabel("ms", now), "Januari 2027");
    assert.equal(trimesterLabel("zh", now), "2027年1月");
});

test("every language's starters carry the placeholder and fill it", () => {
    const now = at("2026-12-22T04:00:00Z");
    for (const lang of ["en", "ms", "zh"] as const) {
        const filled = fillTrimester(STRINGS[lang].starters, lang, now).map((s) => s.text);
        assert.ok(filled.some((t) => t.includes(trimesterLabel(lang, now))), lang);
        assert.ok(!filled.some((t) => t.includes("{trimester}")), lang);
        assert.ok(!filled.some((t) => t.includes("2026")), lang);
    }
});
