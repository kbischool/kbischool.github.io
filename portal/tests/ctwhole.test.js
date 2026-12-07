// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { rolePicker } from "../src/views/common.js";

const structure = { classes: [{ name: "SS1", arms: ["Science", "Commercial"], subjects: ["Mathematics"] }, { name: "JSS1", arms: ["A"], subjects: ["Mathematics"] }], departments: [] };
describe("class teacher of a whole class", () => {
  it("is chosen by class while arms are grouped, and saved as the whole class", () => {
    const p = rolePicker(structure, { group: true });
    const sel = p.el.querySelector("select"); expect([...sel.options].map((o) => o.value)).toEqual(["", "SS1", "JSS1"]);
    sel.value = "SS1"; expect(p.get().classTeacher).toEqual({ class: "SS1", arm: "", whole: true });
  });
  it("keeps class and arm when grouping is off", () => {
    const p = rolePicker(structure, {}); const sel = p.el.querySelector("select");
    expect([...sel.options].map((o) => o.value)).toContain("SS1|Science"); sel.value = "SS1|Commercial"; expect(p.get().classTeacher).toEqual({ class: "SS1", arm: "Commercial" });
  });
  it("shows an existing whole-class teacher as that class", () => {
    const p = rolePicker(structure, { group: true, classTeacher: { class: "SS1", arm: "Science" } }); expect(p.el.querySelector("select").value).toBe("SS1");
  });
});
