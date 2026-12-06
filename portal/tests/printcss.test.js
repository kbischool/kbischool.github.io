import { it, expect } from "vitest";
import { readFileSync } from "node:fs";

it("printing hides the app's own headers but never the report card's logo header", () => {
  const css = readFileSync(new URL("../public/css/base.css", import.meta.url), "utf8");
  const rule = css.match(/@media print\{[^}]*\.no-print[^}]*\}/)[0];
  expect(rule).toContain("header:not(.rc-top)");
  expect(rule).not.toMatch(/[,{]header[,{]/);
});
