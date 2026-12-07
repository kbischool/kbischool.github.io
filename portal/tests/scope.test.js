import { describe, it, expect } from "vitest";
import { levelOf, isLevel, inScope, mergeSheets, armKeysOf } from "../src/lib/scope.js";

const structure = { classes: [{ name: "SS1", arms: ["Science", "Arts", "Commercial"] }, { name: "JSS1", arms: ["A"] }] };
const stu = (id, arm) => ({ id, class: "SS1", arm, classKey: `SS1|${arm}` });
describe("class scope", () => {
  it("tells a whole class from one arm", () => { expect(isLevel("SS1")).toBe(true); expect(isLevel("SS1|Science")).toBe(false); expect(levelOf("SS1|Arts")).toBe("SS1"); });
  it("lists the arms of a level", () => { expect(armKeysOf(structure, "SS1")).toEqual(["SS1|Science", "SS1|Arts", "SS1|Commercial"]); });
  it("a whole class holds every arm, a teacher's own arms hold only those", () => {
    const all = [stu("a", "Science"), stu("b", "Science"), stu("c", "Commercial")];
    expect(all.filter((x) => inScope(x, "SS1")).map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(all.filter((x) => inScope(x, "SS1", ["SS1|Commercial"])).map((x) => x.id)).toEqual(["c"]);
    expect(all.filter((x) => inScope(x, "SS1|Science")).map((x) => x.id)).toEqual(["a", "b"]);
  });
  it("joins the sheets of several arms into one", () => {
    const m = mergeSheets("Mathematics", [{ scores: { 1: { a: { e: 50 } } }, bonus: true, teacher: "Mr A" }, null, { scores: { 1: { c: { e: 40 } }, 2: { c: { e: 9 } } }, bonus: false }]);
    expect(m.scores[1]).toEqual({ a: { e: 50 }, c: { e: 40 } }); expect(m.scores[2].c.e).toBe(9); expect(m.bonus).toBe(false); expect(m.teacher).toBe("Mr A");
    expect(mergeSheets("X", [null, null, null])).toBe(null);
  });
});
