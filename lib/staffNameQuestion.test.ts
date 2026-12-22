import { test } from "node:test";
import assert from "node:assert/strict";

const { staffNameFromQuestion } = await import("./staffNameQuestion.ts");

test("named staff questions give the name to look up", () => {
    assert.equal(staffNameFromQuestion("who is Dr Liew Soung Yue?"), "Liew Soung Yue");
    assert.equal(staffNameFromQuestion("Who is Prof. Dr Choong Chee Keong"), "Choong Chee Keong");
    assert.equal(staffNameFromQuestion("who is goi bok min"), "goi bok min");
    assert.equal(staffNameFromQuestion("what is the email of Ts Tan Teik Boon"), "Tan Teik Boon");
    assert.equal(staffNameFromQuestion("Chiang Jeng Fong's email"), "Chiang Jeng Fong");
    assert.equal(staffNameFromQuestion("siapa Zuraidah"), "Zuraidah");
    assert.equal(staffNameFromQuestion("廖崇儒是谁"), "廖崇儒");
});

test("not a person's name: null", () => {
    for (const q of ["who is my supervisor", "who is eligible for the scholarship", "who is the dean of FICT", "who is responsible for hostel", "who are you", "who is avo", "how do I apply", "who is in charge of exams", "who is the best lecturer"]) {
        assert.equal(staffNameFromQuestion(q), null, q);
    }
});

test("a staff field question with the unit after the name keeps both", async () => {
    const { staffNameQuery } = await import("./staffNameQuestion.ts");
    assert.deepEqual(staffNameQuery("what is the extension number of Dr Wei of FED?"), { name: "Wei", unit: "FED" });
    // Real feedback (10 Dec): person first, then the field, after "what is".
    assert.deepEqual(staffNameQuery("what is Dr Wei  from FED extension number?"), { name: "Wei", unit: "FED" });
    assert.deepEqual(staffNameQuery("May I know Ms Yee from Confucius Institute's email"), { name: "Yee", unit: "Confucius Institute" });
    assert.equal(staffNameQuery("what is the fee for computer science"), null);
    assert.equal(staffNameQuery("what is the bus schedule to westlake"), null);
    assert.deepEqual(staffNameQuery("What's the office phone number of Ms Yip Li Bing from DGS Kampar?"), { name: "Yip Li Bing", unit: "DGS Kampar" });
    assert.deepEqual(staffNameQuery("Dr Wei Chooi Yi extension"), { name: "Wei Chooi Yi", unit: null });
    // A short name alone matches too many people.
    assert.equal(staffNameQuery("who is Dr Wei"), null);
    assert.equal(staffNameQuery("who is the dean of FICT"), null);
});
