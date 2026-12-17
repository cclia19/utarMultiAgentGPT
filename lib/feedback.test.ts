import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const { sanitizeFeedback, feedbackDigest, FileFeedbackStore, LIMITS } = await import("./feedback.ts");

const base = { rating: "dislike", userQuery: "how to book boxvan in kampar?", responseText: "Contact Encik Naim.", comment: "Should say fill in the form first", selectedAgentLabel: "DGS Kampar Assistant", sourceMode: "webFallback", citations: ["https://dgs.kpr.utar.edu.my/"], sessionId: "abc12345-xyz" };

test("feedback is cleaned: rating checked, personal data masked, sizes capped", () => {
    assert.ok("error" in sanitizeFeedback({ ...base, rating: "meh" }));
    assert.ok("error" in sanitizeFeedback({ rating: "like" }));
    const r = sanitizeFeedback({ ...base, comment: "call me at 012-345 6789 or ali@gmail.com", userQuery: "x".repeat(9000) });
    assert.ok(!("error" in r));
    if ("error" in r) return;
    assert.equal(r.input.comment, "call me at [PHONE] or [EMAIL]");
    assert.ok(r.input.question.length <= LIMITS.question);
    assert.equal(r.input.sessionId, "abc12345-xyz");
    assert.equal((sanitizeFeedback({ ...base, sessionId: "bad id!" }) as any).input.sessionId, null);
});

test("screenshots must be a small image data URL, otherwise dropped (feedback kept)", () => {
    const ok = sanitizeFeedback({ ...base, screenshotBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==" });
    assert.equal(!("error" in ok) && ok.screenshot, "data:image/jpeg;base64,/9j/4AAQSkZJRg==");
    const bad = sanitizeFeedback({ ...base, screenshotBase64: "data:text/html;base64,PHNjcmlwdD4=" });
    assert.equal(!("error" in bad) && bad.screenshot, null);
    const huge = sanitizeFeedback({ ...base, screenshotBase64: "data:image/png;base64," + "A".repeat(LIMITS.screenshotChars) });
    assert.equal(!("error" in huge) && huge.screenshot, null);
});

test("the local store keeps, filters, counts and updates feedback", async () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "fb-")), "fb.json");
    const store = new FileFeedbackStore(file);
    const c = sanitizeFeedback(base);
    if ("error" in c) throw new Error();
    const id = await store.add(c.input, { env: "production", ipHash: "ip1", screenshot: "data:image/jpeg;base64,AA==" });
    await store.add({ ...c.input, rating: "like" }, { env: "preview", ipHash: "ip1", screenshot: null });
    assert.equal(await store.recentFrom("ip1", 10), 2);
    assert.equal(await store.recentFrom("ip2", 10), 0);
    assert.equal((await store.list({ rating: "dislike", env: "production" })).length, 1);
    assert.deepEqual(await store.counts("all"), { open: 1, dislikes7d: 1, likes7d: 1 });
    assert.equal(await store.screenshot(id), "data:image/jpeg;base64,AA==");
    await store.update(id, { status: "resolved", note: "Form link added to DGS KB" });
    const [row] = await store.list({ rating: "dislike" });
    assert.equal(row.status, "resolved");
    assert.equal(row.note, "Form link added to DGS KB");
    assert.equal((row as any).ipHash, undefined, "visitor hash is not shown to the admin");
    const imp = { ...c.input, createdAt: "2026-12-09T02:48:51.263Z", env: "production", status: "open" as const, note: "", screenshotUrl: "https://drive.google.com/file/d/x/view", importKey: "sheet:1" };
    assert.equal(await store.importRows([imp, imp]), 1, "re-importing the same row is skipped");
});

test("daily email lists thumbs-down only, and is skipped when there are none", () => {
    const row = (rating: string, q: string) => ({ id: 1, createdAt: "", env: "production", status: "open", note: "", source: "chat", hasScreenshot: false, screenshotUrl: null, rating, question: q, answer: "Answer text", comment: "", agentId: "dgs-kampar", agentLabel: "DGS Kampar Assistant", storeName: "", sourceMode: "webFallback", citations: [], sessionId: null }) as any;
    assert.equal(feedbackDigest([row("like", "a")], { likes: 1, open: 0, adminUrl: "u" }), null);
    const d = feedbackDigest([row("dislike", "how to book boxvan"), row("like", "ok")], { likes: 1, open: 7, adminUrl: "https://x/admin/feedback" })!;
    assert.match(d.subject, /1 new thumbs-down/);
    assert.match(d.text, /how to book boxvan/);
    assert.doesNotMatch(d.text, /\bok\b\n/);
    assert.match(d.text, /Open thumbs-down feedback in total: 7/);
});
