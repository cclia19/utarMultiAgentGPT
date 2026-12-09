import { test } from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
process.env.KB_SESSION_SECRET = "test-secret";
const A = await import("./accounts.ts");

test("usernames follow the department and campus", () => {
    assert.equal(A.defaultUsername("dgs-kampar"), "dgskprchatbot");
    assert.equal(A.defaultUsername("dgs-sungai-long"), "dgsslchatbot");
    assert.equal(A.defaultUsername("fict"), "fictchatbot");
    assert.equal(A.defaultUsername("vp-student-alumni"), "ovpsdarchatbot");
    assert.equal(A.defaultUsername("fass"), "faschatbot");
});

test("passwords hash and verify; generated ones are readable", () => {
    const pw = A.generatePassword();
    assert.match(pw, /^[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}$/);
    const h = A.hashPassword(pw);
    assert.ok(A.verifyPassword(pw, h));
    assert.ok(!A.verifyPassword(pw + "x", h));
    assert.ok(A.weakPasswordReason("short1"));
    assert.equal(A.weakPasswordReason("longer-password-9"), null);
});

test("sessions are signed and expire", () => {
    const s = A.signSession("fictchatbot", 0)!;
    assert.equal(A.readSession(s, 1000), "fictchatbot");
    assert.equal(A.readSession(s, 8 * 864e5), null);
    assert.equal(A.readSession(s.replace(/.$/, (c) => (c === "A" ? "B" : "A")), 1000), null);
});

test("five wrong passwords lock the account", async () => {
    const store = new A.FileAccountStore(path.join(os.tmpdir(), `kb-acc-${process.pid}.json`));
    const now = Date.now();
    await store.save({ username: "fictchatbot", unitIds: ["fict"], passwordHash: A.hashPassword("right-pass-1"), disabled: false, failedCount: 0, createdAt: "", passwordSetAt: "" });
    for (let i = 0; i < 5; i++) assert.equal((await A.signIn(store, "fictchatbot", "wrong", now)).ok, false);
    const locked = await A.signIn(store, "fictchatbot", "right-pass-1", now);
    assert.equal(locked.ok, false);
    assert.equal((await A.signIn(store, "fictchatbot", "right-pass-1", now + 16 * 60e3)).ok, true);
});
