import { describe, it, expect } from "vitest";
import { passMarkOf, withPassMark, DEFAULT_GRADES } from "../src/lib/scores.js";
import { gradeInfo, OYO_GRADES } from "../src/lib/reportcard.js";

const OLD = [{ min: 70, g: "A" }, { min: 60, g: "B" }, { min: 50, g: "C" }, { min: 0, g: "F" }];
describe("pass mark", () => {
  it("is read from the lowest passing grade", () => { expect(passMarkOf(OLD)).toBe(50); expect(passMarkOf(DEFAULT_GRADES)).toBe(40); expect(passMarkOf(OYO_GRADES)).toBe(40); });
  it("moving it from 50 to 40 makes a 45 a pass", () => {
    expect(gradeInfo(45, OLD).failing).toBe(true);
    const g = withPassMark(OLD, 40);
    expect(passMarkOf(g)).toBe(40); expect(gradeInfo(45, g).failing).toBe(false); expect(gradeInfo(39, g).failing).toBe(true); expect(gradeInfo(40, g).g).toBe("C");
  });
  it("can also be raised, dropping grades that now sit below it", () => {
    const g = withPassMark(OYO_GRADES, 55);
    expect(passMarkOf(g)).toBe(55); expect(g.map((b) => b.g)).toEqual(["A", "C", "F"]); expect(gradeInfo(52, g).failing).toBe(true);
  });
});
