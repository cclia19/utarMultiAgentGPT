import { test } from "node:test";
import assert from "node:assert/strict";
const { isMomentary, withMomentaryRetry } = await import("./geminiRetry.ts");
const err = (status: number, message = "") => Object.assign(new Error(message), { status });

test("only momentary errors are retried", () => {
    assert.equal(isMomentary(err(429, "Quota exceeded for metric generate_content_requests, limit PerMinute")), true);
    assert.equal(isMomentary(err(503, "overloaded")), true);
    for (const e of [err(429, "PerDay quota"), err(429, "Your prepayment credits are depleted"), err(402), err(403), err(400), new Error("timed out")]) assert.equal(isMomentary(e), false, e.message);
});

test("a busy moment recovers; a lasting one still fails after three tries", async () => {
    let n = 0;
    const waits: number[] = [];
    const wait = async (ms: number) => void waits.push(ms);
    assert.equal(await withMomentaryRetry(async () => { if (++n < 3) throw err(429); return "ok"; }, wait, () => 0), "ok");
    assert.deepEqual(waits, [1200, 3000]);
    n = 0;
    await assert.rejects(withMomentaryRetry(async () => { n++; throw err(503); }, wait, () => 0));
    assert.equal(n, 3);
    n = 0;
    await assert.rejects(withMomentaryRetry(async () => { n++; throw err(402); }, wait));
    assert.equal(n, 1);
});
