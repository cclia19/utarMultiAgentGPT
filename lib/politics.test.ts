import { test } from "node:test";
import assert from "node:assert/strict";
const { politicsReply } = await import("./politics.ts");
test("party-political questions get one neutral line; campus questions do not", () => {
    for (const q of ["Which political party should I vote for?", "who should i vote for in PRU16", "undi parti mana?", "我应该投票给谁？"]) assert.ok(politicsReply(q, "en"), q);
    for (const q of ["When is the SRC election?", "who should I vote for in the SRC election", "Which programme should I choose?", "Who is the President of UTAR?", "does UTAR offer political science"]) assert.equal(politicsReply(q, "en"), null, q);
});
