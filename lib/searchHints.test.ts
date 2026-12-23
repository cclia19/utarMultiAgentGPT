import { test } from "node:test";
import assert from "node:assert/strict";

const { searchHintsFor } = await import("./searchHints.ts");

test("vehicle words get the UTAR-vehicle hint; other questions get none", () => {
    for (const q of ["how to book Toyota Avanza in kampar campus?", "how to book boxvan to move items in kampar campus?", "can i book the box van", "nak tempah kereta UTAR"])
        assert.match(searchHintsFor(q).join(" "), /Procedures for Booking of UTAR Vehicle/, q);
    for (const q of ["bus to westlake", "how much is the CS fee", "who is dr wei", "can I bring my vanity case"])
        assert.deepEqual(searchHintsFor(q), [], q);
});

test("FSc is written out as Faculty of Science", async () => {
    const { expandUtarTerms } = await import("./searchHints.ts");
    assert.equal(expandUtarTerms("if im from fsc can i take minor"), "if im from Faculty of Science (FSc) can i take minor");
    assert.equal(expandUtarTerms("Faculty of Science (FSc)"), "Faculty of Science (FSc)");
    assert.equal(expandUtarTerms("FSC programmes"), "Faculty of Science (FSc) programmes");
    assert.equal(expandUtarTerms("FICT"), "FICT");
});
