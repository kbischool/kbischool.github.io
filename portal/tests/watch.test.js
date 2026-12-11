import { describe, it, expect } from "vitest";
import { watchMany } from "../src/lib/watch.js";

/** A fake database: one listener per key that answers when the test says so. */
function fake() { const on = {}; return { on, subscribe: (k, cb) => { on[k] = cb; return () => { delete on[k]; }; } }; }

describe("a teacher with several classes", () => {
  it("is not reported until every class has answered, so a read-once caller sees all of them", () => {
    const db = fake(); const seen = [];
    watchMany(["SS1|Science", "SS2|Science", "SS2|Arts"], db.subscribe, (list) => seen.push(list.map((s) => s.name)));
    db.on["SS1|Science"]([{ name: "A" }]); expect(seen).toEqual([]);
    db.on["SS2|Science"]([{ name: "B" }, { name: "C" }]); expect(seen).toEqual([]);
    db.on["SS2|Arts"]([]); expect(seen).toEqual([["A", "B", "C"]]);
  });
  it("then keeps reporting changes, in a steady order", () => {
    const db = fake(); const seen = [];
    watchMany(["x", "y"], db.subscribe, (list) => seen.push(list.map((s) => s.name)));
    db.on.y([{ name: "Y1" }]); db.on.x([{ name: "X1" }]); db.on.y([{ name: "Y1" }, { name: "Y2" }]);
    expect(seen).toEqual([["X1", "Y1"], ["X1", "Y1", "Y2"]]);
  });
  it("stops listening when asked", () => {
    const db = fake(); const off = watchMany(["x"], db.subscribe, () => {}); off(); expect(Object.keys(db.on)).toEqual([]);
  });
});
