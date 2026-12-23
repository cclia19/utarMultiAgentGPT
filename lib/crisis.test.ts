import { test } from "node:test";
import assert from "node:assert/strict";
const { crisisKind, crisisReply } = await import("./crisis.ts");

test("a student who may hurt themselves gets the fixed support reply", () => {
    for (const q of ["I failed again and I don't want to live anymore", "i dont wanna live", "I want to die", "thinking of killing myself", "I feel suicidal", "saya nak bunuh diri", "tak nak hidup lagi", "我不想活了", "I keep cutting myself"]) assert.equal(crisisKind(q), "self_harm", q);
    const en = crisisReply("I want to die", "en")!;
    for (const must of ["999", "03-7627 2929", "15999", "15555", "016-210 0863", "016-210 0861", "KB006"]) assert.ok(en.includes(must), must);
    assert.match(crisisReply("我不想活了", "en")!, /一个人扛着/);
    assert.match(crisisReply("saya nak bunuh diri", "en")!, /bersimpati/);
});

test("a student reporting harassment is told who to report to", () => {
    for (const q of ["my lecturer is sexually harassing me, who can i report to", "someone molested me on the bus", "gangguan seksual", "我被性骚扰了"]) assert.equal(crisisKind(q), "harassment", q);
    assert.match(crisisReply("my lecturer is sexually harassing me", "en")!, /Head of the Department of Student Affairs[\s\S]*Division of Human Resource/);
});

test("ordinary and academic questions are left alone", () => {
    for (const q of ["What is the harassment policy?", "is there a suicide prevention talk", "I'm so stressed about my exams", "I don't want to live in Kampar hostel", "I want to live near campus", "how to grow a die-cast project", "my laptop died", "I want to die laughing", "I don't want to live with roommates", "grape", "is there a cut-off point"]) assert.equal(crisisKind(q), null, q);
});
