import test from "node:test";
import assert from "node:assert/strict";
import { findPinnedMatch, isActive, pinnedLanguage, pinnedText, questionSimilarity, sanitizePinned, type PinnedAnswer } from "./pinnedAnswers.ts";

const pin = (id: string, examples: string[], status: PinnedAnswer["status"] = "live"): PinnedAnswer => ({
    id,
    title: id,
    examples,
    answers: { en: `EN ${id}`, ms: `MS ${id}`, zh: "" },
    agentId: "general",
    status,
    updatedAt: "2026-12-17T00:00:00.000Z",
});

const kb104 = pin("kb104", ["How do we book KB104 for our documentary filming?", "Bagaimana kami boleh menempah KB104 untuk penggambaran dokumentari?", "我们怎样预订KB104拍摄纪录片？"]);
const events = pin("events", ["What events are happening around UTAR in January?", "Any upcoming activities organized by clubs and societies?", "What events are happening around UTAR in January? Any upcoming activities organized by clubs and societies?"]);
const gear = pin("gear", ["How do we borrow filming equipment from the university?", "我们怎样借用大学的拍摄器材？"]);
const all = [kb104, events, gear];

test("the stage questions match their pinned answer exactly", () => {
    for (const [q, id] of [
        ["How do we book KB104 for our documentary filming?", "kb104"],
        ["What events are happening around UTAR in January? Any upcoming activities organized by clubs and societies?", "events"],
        ["How do we borrow filming equipment from the university?", "gear"],
    ]) {
        assert.equal(findPinnedMatch(q, all, { live: true })?.answer.id, id, q);
    }
});

test("small rewordings, typos in punctuation and other languages still match", () => {
    const cases: [string, string][] = [
        ["how can we book KB104 for filming our documentary", "kb104"],
        ["How do I book KB104 for documentary filming?!", "kb104"],
        ["What events are happening at UTAR in January?", "events"],
        ["any upcoming activities organised by clubs and societies", "events"],
        ["How can we borrow filming equipment from university?", "gear"],
        ["我们怎样借用大学的拍摄器材", "gear"],
        ["Bagaimana kami boleh menempah KB104 untuk penggambaran dokumentari", "kb104"],
    ];
    for (const [q, id] of cases) assert.equal(findPinnedMatch(q, all, { live: true })?.answer.id, id, q);
});

test("different questions do not get a pinned answer", () => {
    for (const q of [
        "How do I book a sports hall?",
        "When does the January 2027 trimester start?",
        "How do I borrow books from the library?",
        "hi",
        "KB104",
        "What is the fee for the foundation programme?",
    ]) {
        assert.equal(findPinnedMatch(q, all, { live: true }), null, q);
    }
});

test("'testing only' answers show on preview and local, never on the live site", () => {
    const t = pin("t", ["How do we book KB104 for our documentary filming?"], "test");
    assert.equal(findPinnedMatch("How do we book KB104 for our documentary filming?", [t], { live: true }), null);
    assert.equal(findPinnedMatch("How do we book KB104 for our documentary filming?", [t], { live: false })?.answer.id, "t");
    assert.equal(isActive({ status: "off" }, false), false);
    assert.equal(isActive({ status: "live" }, true), true);
});

test("the answer language follows the chat page choice, then the question", () => {
    assert.equal(pinnedLanguage("How do we book KB104?", ""), "en");
    assert.equal(pinnedLanguage("我们怎样借用大学的拍摄器材？", ""), "zh");
    assert.equal(pinnedLanguage("Bagaimana kami boleh meminjam peralatan penggambaran?", ""), "ms");
    assert.equal(pinnedLanguage("How do we book KB104?", "zh"), "zh");
    // No Chinese text written: fall back to English.
    assert.equal(pinnedText(kb104, "zh"), "EN kb104");
    assert.equal(pinnedText(kb104, "ms"), "MS kb104");
});

test("similarity is symmetric and 1 for the same question", () => {
    const a = "How do we borrow filming equipment from the university?";
    assert.equal(questionSimilarity(a, a), 1);
    assert.equal(questionSimilarity(a, "borrow equipment"), questionSimilarity("borrow equipment", a));
});

test("the admin form is checked before saving", () => {
    assert.deepEqual(sanitizePinned({ title: "", examples: "x y", answers: { en: "a" } }), { error: "Give it a short name." });
    assert.deepEqual(sanitizePinned({ title: "t", examples: "", answers: { en: "a" } }), { error: "Add at least one example question." });
    assert.deepEqual(sanitizePinned({ title: "t", examples: "book KB104", answers: {} }), { error: "Write the answer in at least one language." });
    assert.deepEqual(sanitizePinned({ title: "t", examples: "hi", answers: { en: "a" } }), { error: "Each example question needs at least two meaningful words." });
    const ok = sanitizePinned({ title: " KB104 ", examples: "book KB104 room\n\n  filming room KB104 ", answers: { en: "Answer" }, status: "weird" }, new Date(0)) as PinnedAnswer;
    assert.equal(ok.title, "KB104");
    assert.deepEqual(ok.examples, ["book KB104 room", "filming room KB104"]);
    assert.equal(ok.status, "off");
    assert.equal(ok.agentId, "general");
});
