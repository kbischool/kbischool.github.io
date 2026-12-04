import { it, expect } from "vitest";
import { checkPassword, passwordOk, SIGNUP_ROLES } from "../src/lib/password.js";

it("accepts a password with 8+ characters, a letter and a number", () => {
  expect(passwordOk("Kbi2026ok")).toBe(true);
  expect(passwordOk("abcdefg1")).toBe(true);
});
it("rejects short, number-only and letter-only passwords, and says which rule failed", () => {
  expect(passwordOk("Ab1")).toBe(false);
  expect(passwordOk("12345678")).toBe(false);
  expect(passwordOk("abcdefgh")).toBe(false);
  expect(checkPassword("abcdefgh").find((r) => r.id === "digit").ok).toBe(false);
  expect(checkPassword("abcdefgh").find((r) => r.id === "len").ok).toBe(true);
});
it("offers parent, student and staff at sign-up", () => {
  expect(SIGNUP_ROLES.map((r) => r.id)).toEqual(["parent", "student", "teacher"]);
  expect(SIGNUP_ROLES.find((r) => r.id === "teacher").title).toBe("Staff");
});
