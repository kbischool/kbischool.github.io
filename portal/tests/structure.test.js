import { describe, it, expect } from "vitest";
import { subjectsForClass, classesForSubject, subjectsByLevel, allSubjects, levelOf, sameStructure, DEFAULT_SUBJECTS_BY_LEVEL } from "../src/lib/structure.js";
const structure = { classes: ["JSS1", "JSS3", "SS2"].map((name) => ({ name, arms: ["A", "B"] })) };
describe("subjects by level", () => {
  it("separates JSS and SS subjects", () => {
    expect(subjectsForClass(structure, "JSS3")).toContain("Basic Science and Technology");
    expect(subjectsForClass(structure, "SS2")).not.toContain("Basic Science and Technology");
    expect(subjectsForClass(structure, "SS2")).toContain("Biology");
    expect(subjectsForClass(structure, "JSS3")).not.toContain("Biology");
    expect(levelOf("JSS1")).toBe("JSS"); expect(levelOf("SS3")).toBe("SS");
  });
  it("teaches History in JSS only, not in senior secondary", () => {
    expect(subjectsForClass(structure, "JSS1")).toContain("History");
    expect(subjectsForClass(structure, "SS2")).not.toContain("History");
    expect(classesForSubject(structure, "History").map((c) => c.name)).toEqual(["JSS1", "JSS3"]);
    const old = { classes: structure.classes, subjects: ["Mathematics", "History"] };
    expect(subjectsByLevel(old).SS).not.toContain("History");
    expect(subjectsByLevel(old).JSS).toContain("History");
  });
  it("offers a subject only in classes where it is taught", () => {
    expect(classesForSubject(structure, "Basic Science and Technology").map((c) => c.name)).toEqual(["JSS1", "JSS3"]);
    expect(classesForSubject(structure, "Biology").map((c) => c.name)).toEqual(["SS2"]);
    expect(classesForSubject(structure, "Mathematics").map((c) => c.name)).toEqual(["JSS1", "JSS3", "SS2"]);
  });
  it("splits an older flat subject list sensibly", () => {
    const old = { classes: structure.classes, subjects: ["English Language", "Mathematics", "Basic Science", "Biology", "Civic Education"] };
    const b = subjectsByLevel(old);
    expect(b.JSS).toEqual(["English Language", "Mathematics", "Basic Science", "Civic Education"]);
    expect(b.SS).toEqual(["English Language", "Mathematics", "Biology", "Civic Education"]);
  });
  it("uses the school's own per-level lists when saved", () => {
    const own = { classes: structure.classes, subjectsByLevel: { JSS: ["Basic Science"], SS: ["Mathematics"] } };
    expect(subjectsForClass(own, "JSS1")).toEqual(["Basic Science"]); expect(allSubjects(own)).toEqual(["Basic Science", "Mathematics"]);
    expect(DEFAULT_SUBJECTS_BY_LEVEL.JSS.length).toBeGreaterThan(10);
  });
});
describe("public class list sync", () => {
  const withArms = { classes: [{ name: "SS1", arms: ["Science", "Arts", "Commercial"] }] };
  it("spots a public copy that is missing the arms", () => {
    expect(sameStructure({ classes: [{ name: "SS1", arms: [] }] }, withArms)).toBe(false);
  });
  it("ignores key order", () => {
    expect(sameStructure({ classes: [{ arms: ["Science", "Arts", "Commercial"], name: "SS1" }] }, withArms)).toBe(true);
  });
});
describe("JSS default subjects (new curriculum)", () => {
  it("lists the combined and new JSS subjects, JSS only", () => {
    const jss = DEFAULT_SUBJECTS_BY_LEVEL.JSS;
    ["Basic Science and Technology", "Religion and National Values", "Prevocational Studies", "History", "Music"].forEach((s) => expect(jss).toContain(s));
    expect(jss).not.toContain("Basic Technology");
    ["Basic Science and Technology", "Religion and National Values", "Prevocational Studies", "History", "Music"].forEach((s) => expect(subjectsForClass(structure, "SS2")).not.toContain(s));
  });
});
