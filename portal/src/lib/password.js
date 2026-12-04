/** The rules a new password must meet. Shown live under the password box and checked again before the account is created. */
export const PASSWORD_RULES = [
  { id: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "letter", label: "At least one letter (a to z)", test: (p) => /[A-Za-z]/.test(p) },
  { id: "digit", label: "At least one number (0 to 9)", test: (p) => /\d/.test(p) },
];
export const checkPassword = (p = "") => PASSWORD_RULES.map((r) => ({ id: r.id, label: r.label, ok: r.test(p) }));
export const passwordOk = (p = "") => checkPassword(p).every((r) => r.ok);

/** Who the person says they are before they create an account. Kept so the right registration form opens after the email is verified. */
export const SIGNUP_ROLES = [
  { id: "parent", title: "Parent", text: "See your child's attendance, results and reports." },
  { id: "student", title: "Student", text: "See your own results and class work." },
  { id: "teacher", title: "Staff", text: "Teachers: take attendance and enter scores." },
];
const KEY = "kbi.signupRole";
export const saveSignupRole = (r) => { try { localStorage.setItem(KEY, r); } catch { /* private mode: the pick screen is shown instead */ } };
export const readSignupRole = () => { try { const r = localStorage.getItem(KEY); return SIGNUP_ROLES.some((x) => x.id === r) ? r : null; } catch { return null; } };
export const clearSignupRole = () => { try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ } };
