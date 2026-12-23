import { test } from "node:test";
import assert from "node:assert/strict";

const { bothCampusOffices, campusFamily } = await import("./campusOffices.ts");

const ASK_CAMPUS = "Could you please specify which campus you are referring to (Kampar or Sungai Long)?";

test("a 'which campus?' question for a campus office answers from both campuses", () => {
    assert.deepEqual(
        bothCampusOffices({ agentId: "cfs-kampar", needsClarification: true, clarificationQuestion: ASK_CAMPUS, message: "How long is the Foundation programme?" }),
        ["cfs-kampar", "cfs-sungai-long"]
    );
    assert.deepEqual(
        bothCampusOffices({ agentId: "dsa-sungai-long", needsClarification: true, clarificationQuestion: ASK_CAMPUS, message: "How do I join a student society?" }),
        ["dsa-kampar", "dsa-sungai-long"]
    );
});

test("when the router left it on General, the office comes from the question", () => {
    for (const [message, family] of [
        ["Where can I get counselling at UTAR?", "dsa"],
        ["When is the SRC election?", "dsa"],
        ["How do I report a broken air conditioner in my classroom?", "def"],
        ["How do I apply for a car sticker?", "dgs"],
        ["How do I buy a monthly bus pass?", "dgs"],
        ["Where is the lost and found?", "dss"],
        ["What subjects are in Foundation in Arts?", "cfs"],
        ["What does DSS do?", "dss"],
        ["DSA office hours", "dsa"],
    ]) {
        assert.deepEqual(
            bothCampusOffices({ agentId: "general", needsClarification: true, clarificationQuestion: ASK_CAMPUS, message }),
            [`${family}-kampar`, `${family}-sungai-long`],
            message
        );
    }
});

test("other follow-up questions are left alone", () => {
    // Not about the campus.
    assert.equal(
        bothCampusOffices({ agentId: "general", needsClarification: true, clarificationQuestion: "Which faculty or centre do you belong to?", message: "Can I take more than 20 credit hours?" }),
        null
    );
    // No follow-up question at all.
    assert.equal(bothCampusOffices({ agentId: "dsa-kampar", needsClarification: false, message: "counselling" }), null);
    // General question with no campus office behind it.
    assert.equal(
        bothCampusOffices({ agentId: "general", needsClarification: true, clarificationQuestion: ASK_CAMPUS, message: "Where is the main entrance?" }),
        null
    );
    // A faculty is not a campus office.
    assert.equal(
        bothCampusOffices({ agentId: "fict", needsClarification: true, clarificationQuestion: ASK_CAMPUS, message: "FICT office hours" }),
        null
    );
});

test("campus family of an office id", () => {
    assert.equal(campusFamily("dgs-kampar"), "dgs");
    assert.equal(campusFamily("def-sungai-long"), "def");
    assert.equal(campusFamily("dace"), null);
});

test("venue, hall and vehicle bookings belong to DGS, repairs to DEF", () => {
    const ask = (message: string) => bothCampusOffices({ agentId: "general", needsClarification: true, clarificationQuestion: "Which campus?", message });
    assert.deepEqual(ask("How to get the venue availability for me to organize events"), ["dgs-kampar", "dgs-sungai-long"]);
    assert.deepEqual(ask("how do I book a hall"), ["dgs-kampar", "dgs-sungai-long"]);
    assert.deepEqual(ask("how to book the box van"), ["dgs-kampar", "dgs-sungai-long"]);
    assert.deepEqual(ask("the aircon in my classroom is broken"), ["def-kampar", "def-sungai-long"]);
});

test("a campus question in Chinese or Malay also answers from both campus offices", async () => {
    const { isCampusQuestion } = await import("./campusOffices.ts");
    assert.equal(isCampusQuestion("请问您是哪一个校园（金宝或双溪龙）的学生或教职员？"), true);
    assert.equal(isCampusQuestion("Kampus mana, Kampar atau Sungai Long?"), true);
    assert.equal(isCampusQuestion("请问您是哪个学院的？"), false);
    assert.deepEqual(
        bothCampusOffices({ agentId: "dgs-kampar", needsClarification: true, clarificationQuestion: "请问您是哪一个校园（金宝或双溪龙）的学生？", message: "我们怎样借用大学的拍摄器材？" }),
        ["dgs-kampar", "dgs-sungai-long"]
    );
});

test("campus from the student's words and room codes", async () => {
    const { campusFromText } = await import("./campusOffices.ts");
    assert.equal(campusFromText("How do we book KB104 for filming?"), "sungai-long");
    assert.equal(campusFromText("Where is block N? Room N003"), "kampar");
    assert.equal(campusFromText("library hours at sg long"), "sungai-long");
    assert.equal(campusFromText("Kampar campus clinic"), "kampar");
    assert.equal(campusFromText("双溪龙校区的图书馆"), "sungai-long");
    assert.equal(campusFromText("金宝校区"), "kampar");
    assert.equal(campusFromText("Kampar and Sungai Long bus"), null);
    assert.equal(campusFromText("How do I apply for hostel?"), null);
    assert.equal(campusFromText("UCCD1004 assignment"), null);
    assert.equal(campusFromText("I got an A for my exam"), null);
    assert.equal(campusFromText("Group B 120 students, RM 500"), null);
});

test("the campus comes from the question, then the chat, then the saved setting", async () => {
    const { resolveCampus } = await import("./campusOffices.ts");
    const history = [
        { role: "user", parts: [{ text: "I study at Kampar" }] },
        { role: "model", parts: [{ text: "### Kampar campus ... ### Sungai Long campus ..." }] },
    ];
    assert.deepEqual(resolveCampus({ message: "Where is the clinic in Sungai Long?", history, preference: "kampar" }), { campus: "sungai-long", from: "question" });
    assert.deepEqual(resolveCampus({ message: "Where is the clinic?", history, preference: "sungai-long" }), { campus: "kampar", from: "chat" });
    assert.deepEqual(resolveCampus({ message: "Where is the clinic?", history: [], preference: "sungai-long" }), { campus: "sungai-long", from: "setting" });
    assert.deepEqual(resolveCampus({ message: "Where is the clinic?", history: [], preference: "" }), { campus: null, from: null });
    // The bot's own both-campus answers never set the campus.
    assert.deepEqual(resolveCampus({ message: "and the counselling office?", history: [history[1]] }), { campus: null, from: null });
});

test("campus guard: never guess a campus, follow the known one", async () => {
    const { applyCampusGuard } = await import("./campusOffices.ts");
    // Router picked Kampar on its own, no campus known: answer from both.
    assert.deepEqual(applyCampusGuard({ agentId: "dsa-kampar" }, null), { agentId: "dsa-kampar", secondaryAgentId: "dsa-sungai-long" });
    assert.deepEqual(applyCampusGuard({ agentId: "dgs-sungai-long", secondaryAgentId: "fict" }, null), { agentId: "dgs-kampar", secondaryAgentId: "dgs-sungai-long" });
    // Known campus: that campus only.
    assert.deepEqual(applyCampusGuard({ agentId: "dsa-kampar", secondaryAgentId: "dsa-sungai-long" }, "sungai-long"), { agentId: "dsa-sungai-long", secondaryAgentId: null });
    assert.deepEqual(applyCampusGuard({ agentId: "dgs-kampar" }, "sungai-long"), { agentId: "dgs-sungai-long", secondaryAgentId: null });
    assert.deepEqual(applyCampusGuard({ agentId: "fict", secondaryAgentId: "dss-kampar" }, "sungai-long"), { agentId: "fict", secondaryAgentId: "dss-sungai-long" });
    // Offices that are not per campus are untouched.
    assert.deepEqual(applyCampusGuard({ agentId: "fict" }, null), { agentId: "fict", secondaryAgentId: null });
    assert.deepEqual(applyCampusGuard({ agentId: "general", secondaryAgentId: "dace" }, "kampar"), { agentId: "general", secondaryAgentId: "dace" });
});

test("a both-campus answer that names one campus gets a line for the other", async () => {
    const { addMissingCampusLine } = await import("./campusOffices.ts");
    const offices = {
        kampar: { name: "Department of Student Affairs (Kampar Campus)", website: "https://dsa.kpr.utar.edu.my/" },
        "sungai-long": { name: "Department of Student Affairs (Sungai Long Campus)", website: "https://dsa.sl.utar.edu.my/" },
    };
    const kOnly = "The counselling centre at the Kampar campus is in Block C.\n\n**Next step:** Walk in.\n\n### 🔗 Official Links\n- [DSA](https://dsa.kpr.utar.edu.my/)";
    const out = addMissingCampusLine(kOnly, offices, "en");
    assert.match(out, /\*\*Sungai Long campus:\*\* The details above are for Kampar campus\. If you're at Sungai Long, contact \[Department of Student Affairs \(Sungai Long Campus\)\]\(https:\/\/dsa\.sl\.utar\.edu\.my\/\) or call \[03-9086 0288\]/);
    assert.ok(out.indexOf("Sungai Long campus:") < out.indexOf("### 🔗"), "added before the links");
    assert.match(addMissingCampusLine("双溪龙校区的辅导中心在KA楼。", offices, "zh"), /\*\*金宝校区：\*\* 以上是双溪龙校区的资料.*05-468 8888/);
    assert.match(addMissingCampusLine("Pusat kaunseling di kampus Sungai Long.", offices, "ms"), /\*\*Kampus Kampar:\*\*/);
    // Both campuses named, or none: unchanged.
    const both = "### Kampar campus\nBlock C\n### Sungai Long campus\nBlock KA";
    assert.equal(addMissingCampusLine(both, offices, "en"), both);
    assert.equal(addMissingCampusLine("Counselling is free for all students.", offices, "en"), "Counselling is free for all students.");
});

test("KA Block and KB Block are Sungai Long", async () => {
    const { campusFromText } = await import("./campusOffices.ts");
    assert.equal(campusFromText("Where is the nearest AED in KA Block or KB Block?"), "sungai-long");
    assert.equal(campusFromText("Block KB level 5"), "sungai-long");
    assert.equal(campusFromText("where is Block E"), null);
});
