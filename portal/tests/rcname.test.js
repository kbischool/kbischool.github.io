import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
it("the pupil name is centred in the report card and its dialog title", () => {
  const css = readFileSync(new URL("../public/css/app.css", import.meta.url), "utf8");
  expect(css).toMatch(/\.rc-name\{text-align:center\}/); expect(css).toMatch(/\.dlg:has\(\.rc-scroll\)>h2\{text-align:center\}/);
});
