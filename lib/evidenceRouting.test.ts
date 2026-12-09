import { test } from "node:test";
import assert from "node:assert/strict";

const { batches, rankOwners, storeOwners, MAX_STORES_PER_REQUEST } = await import("./evidenceRouting.ts");

test("stores are probed in groups of at most 5 (the File Search limit)", () => {
    const groups = batches(Array.from({ length: 12 }, (_, i) => i));
    assert.deepEqual(groups.map((g) => g.length), [5, 5, 2]);
    assert.equal(MAX_STORES_PER_REQUEST, 5);
});

test("the department whose documents answered most often ranks first", () => {
    const unit = (id: string, store: string) => ({ id, storeResourceIds: [store] }) as any;
    const owners = storeOwners([unit("dsa-kampar", "s/dsa"), unit("general", "s/gen"), unit("dgs-kampar", "s/dgs")]);
    const ranked = rankOwners([{ stores: ["s/dsa", "s/dsa"] }, { stores: ["s/gen"] }, { stores: ["s/unknown"] }], owners);
    assert.deepEqual(ranked.map((u) => u.id), ["dsa-kampar", "general"]);
    assert.deepEqual(rankOwners([], owners), []);
});
