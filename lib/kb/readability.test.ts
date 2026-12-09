import { test } from "node:test";
import assert from "node:assert/strict";
const { unreadableReason } = await import("./readability.ts");

const good = "# Guideline on Online Venue Booking\n\n" + "Staff and students may book venues through UTAR Web2. Bookings must be made at least three working days before the event. ".repeat(10);

test("a normal document passes", () => {
    assert.equal(unreadableReason(good), null);
});

test("the July 2026 DGS import (quoted lines, literal \\r\\n) is rejected", () => {
    const bad = Array.from({ length: 20 }, (_, i) => `    '*   Booking rule number ${i} for UTAR vehicles.\\r\\n'`).join("\n");
    assert.match(unreadableReason(bad) ?? "", /escape codes|quotes/);
});

test("an empty or scanned file is rejected", () => {
    assert.match(unreadableReason("# Title\n\n  ") ?? "", /almost no text/);
});

test("spaced-out letters are rejected", () => {
    assert.match(unreadableReason("U T A R V E N U E B O O K I N G ".repeat(10)) ?? "", /split apart/);
});

test("broken encoding is rejected", () => {
    assert.match(unreadableReason("Students â€™ guide Ã© ".repeat(30)) ?? "", /encoding/);
});
