import { describe, it, expect } from "vitest";
import { buildClassCards, rankAcrossArms } from "../src/lib/reportcard.js";

const mk = (id, arm, name) => ({ id, name, class: "SS1", arm, classKey: `SS1|${arm}`, gender: "M", status: "active" });
const roster = [mk("s1", "Science", "A Sci"), mk("s2", "Science", "B Sci"), mk("c1", "Commercial", "C Com")];
const sheet = (arm, subject, per) => ({ classKey: `SS1|${arm}`, subject, scores: { 1: Object.fromEntries(Object.entries(per).map(([id, e]) => [id, { a: 5, b: 5, c: 5, e }])) } });
const school = (rep) => ({ id: "x", name: "S", structure: { departments: ["Science", "Commercial"] }, scoring: undefined, report: rep });

describe("ranking across arms", () => {
  const sheets = [sheet("Science", "Mathematics", { s1: 60, s2: 40 }), sheet("Commercial", "Mathematics", { c1: 50 })];
  const run = (rep) => buildClassCards({ roster, sheets, term: 1, session: "2026/2027", school: school(rep) });
  it("is on unless the admin turns it off", () => { expect(rankAcrossArms({})).toBe(true); expect(rankAcrossArms({ report: { rankAcrossArms: false } })).toBe(false); });
  it("ranks all three together and keeps each arm on the card", () => {
    const c = run({}); const by = Object.fromEntries(c.map((x) => [x.studentId, x]));
    expect(c.every((x) => x.counts.classSize === 3)).toBe(true);
    expect([by.s1.counts.position, by.c1.counts.position, by.s2.counts.position]).toEqual([1, 2, 3]);
    expect(by.c1.student).toMatchObject({ className: "SS1", arm: "Commercial" });
  });
  it("ranks per arm when turned off", () => {
    const c = run({ rankAcrossArms: false }); const by = Object.fromEntries(c.map((x) => [x.studentId, x]));
    expect(by.c1.counts.classSize).toBe(1); expect(by.c1.counts.position).toBe(1); expect(by.s2.counts.position).toBe(2);
  });
});
