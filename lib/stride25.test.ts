import { test } from "node:test";
import assert from "node:assert/strict";

const { isStride25Overview, stride25Reply } = await import("./stride25.ts");

test("STRIDE25 overview questions get the fixed reply; detailed ones go to the knowledge base", () => {
    for (const q of ["Tell me more about UTAR STRIDE25", "what is stride25?", "STRIDE25", "utar stride 25", "Ceritakan tentang UTAR STRIDE25", "介绍一下 UTAR STRIDE25", "STRIDE25是什么"]) {
        assert.equal(isStride25Overview(q), true, q);
    }
    for (const q of ["can I use a smartwatch for STRIDE25?", "how do I register for STRIDE25?", "when is the exam", "Can my family join STRIDE25?"]) {
        assert.equal(isStride25Overview(q), false, q);
    }
});

test("the reply has the dates, fee, registration link and contacts in every language", () => {
    for (const lang of ["en", "ms", "zh"]) {
        const r = stride25Reply(lang);
        for (const must of ["2027", "RM25", "https://forms.gle/1foTPae7sVoUeGnp7", "ussrc.kpr@utar.edu.my", "ussrc.sl@utar.edu.my", "125,000", "2.5"]) assert.ok(r.includes(must), `${lang}: ${must}`);
    }
});
