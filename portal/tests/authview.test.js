// @vitest-environment jsdom
import { it, expect, vi, beforeEach } from "vitest";
const created = [];
vi.mock("../src/lib/firebase.js", () => ({ auth: {} }));
vi.mock("firebase/auth", () => ({
  applyActionCode: async () => {}, createUserWithEmailAndPassword: async (_a, e, p) => { created.push([e, p]); return { user: { email: e } }; },
  signInWithEmailAndPassword: async () => {}, signInWithPopup: async () => {}, GoogleAuthProvider: class {}, sendEmailVerification: async () => {}, sendPasswordResetEmail: async () => {}, signOut: async () => {},
}));
vi.mock("../src/lib/data.js", () => ({ registerTeacher: async () => {}, registerParent: async () => {}, registerStudent: async () => {}, publicSchools: async () => [], DEFAULT_STRUCTURE: { classes: [] } }));
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
beforeEach(() => { created.length = 0; localStorage.clear(); document.body.replaceChildren(); });

async function mountAuth(kind) {
  const { authView } = await import("../src/views/auth.js"); const el = authView(kind); document.body.append(el); return el;
}
const submit = (form) => form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));

it("shows log in and create account together, with the right tab open", async () => {
  const el = await mountAuth("register");
  expect(el.querySelector(".auth-login")).not.toBeNull(); expect(el.querySelector(".auth-create")).not.toBeNull();
  expect(el.querySelector(".auth-wrap").dataset.view).toBe("register");
  expect([...el.querySelectorAll(".auth-tab")].map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true"]);
  expect([...el.querySelectorAll(".role-card strong")].map((n) => n.textContent)).toEqual(["Parent", "Student", "Staff"]);
});

it("will not create an account until a role is chosen, the password follows the rules and both passwords match", async () => {
  const el = await mountAuth("register"); const form = el.querySelector(".auth-create form"); const out = form.querySelector("[role=alert]");
  el.querySelector("#cem").value = "mrs@example.com"; el.querySelector("#cpw").value = "Kbi2026ok"; el.querySelector("#cpw2").value = "Kbi2026ok";
  submit(form); await tick(); expect(out.textContent).toContain("Step 1"); expect(created).toHaveLength(0);
  form.querySelector("input[value=teacher]").click(); form.querySelector("input[value=teacher]").dispatchEvent(new Event("change", { bubbles: true }));
  el.querySelector("#cpw").value = "short"; el.querySelector("#cpw2").value = "short"; submit(form); await tick(); expect(out.textContent).toContain("rules"); expect(created).toHaveLength(0);
  el.querySelector("#cpw").value = "Kbi2026ok"; el.querySelector("#cpw2").value = "Kbi2026no"; submit(form); await tick(); expect(out.textContent).toContain("do not match"); expect(created).toHaveLength(0);
  el.querySelector("#cpw2").value = "Kbi2026ok"; submit(form); await tick();
  expect(created).toEqual([["mrs@example.com", "Kbi2026ok"]]);
  expect(localStorage.getItem("kbi.signupRole")).toBe("teacher");
});

it("ticks each password rule as it is met", async () => {
  const el = await mountAuth("register"); const pw = el.querySelector("#cpw");
  pw.value = "abcdefgh"; pw.dispatchEvent(new Event("input"));
  expect([...el.querySelectorAll(".pw-rules li")].map((l) => l.dataset.ok)).toEqual(["true", "true", "false"]);
  pw.value = "abcdefg1"; pw.dispatchEvent(new Event("input"));
  expect([...el.querySelectorAll(".pw-rules li")].map((l) => l.dataset.ok)).toEqual(["true", "true", "true"]);
});

it("opens the registration form for the role chosen at sign-up, once the email is verified", async () => {
  localStorage.setItem("kbi.signupRole", "parent");
  const { onboardingView } = await import("../src/views/auth.js"); const el = onboardingView({ email: "p@x.com", uid: "u1" }, () => {}); document.body.append(el); await tick();
  expect(el.querySelector("h1").textContent).toBe("Join as a parent");
  expect(el.querySelector(".req-note")).not.toBeNull();
});
