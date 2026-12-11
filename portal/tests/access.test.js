import { describe, it, expect } from "vitest";
import { plannedAccess } from "../src/lib/access.js";

const structure = { classes: [{ name: "SS1", arms: ["Science", "Arts", "Commercial"] }, { name: "SS2", arms: ["Science", "Arts"] }, { name: "JSS1", arms: [] }] };

describe("teacher access follows the current arms", () => {
  it("a whole-class teacher saved before SS2 had arms gets every arm", () => {
    const t = { classTeacher: { class: "SS2", arm: "", whole: true }, assignmentsList: [], classKeys: ["SS2|"], classTeachKeys: ["SS2|"] };
    const p = plannedAccess(t, structure);
    expect(p.changed).toBe(true);
  });
  it("a subject given for a whole class covers each arm, not the empty arm", () => {
    const t = { classTeacher: null, assignmentsList: [{ subject: "Physics", class: "SS2", arm: "" }], classKeys: ["SS2|"], classTeachKeys: [] };
    const p = plannedAccess(t, structure);
    expect(p.assignments.map((a) => a.arm)).toEqual(["Science", "Arts"]); expect(p.changed).toBe(true);
  });
  it("a class without arms keeps the empty arm and an up-to-date teacher is left alone", () => {
    const t = { classTeacher: null, assignmentsList: [{ subject: "Physics", class: "JSS1", arm: "" }, { subject: "Physics", class: "SS1", arm: "Science" }], classKeys: ["JSS1|", "SS1|Science"], classTeachKeys: [] };
    expect(plannedAccess(t, structure).changed).toBe(false);
  });
  it("an up-to-date whole-class teacher is unchanged", () => {
    const t = { classTeacher: { class: "SS2", arm: "", whole: true }, assignmentsList: [], classKeys: ["SS2|Science", "SS2|Arts"], classTeachKeys: ["SS2|Science", "SS2|Arts"] };
    expect(plannedAccess(t, structure).changed).toBe(false);
  });
});
