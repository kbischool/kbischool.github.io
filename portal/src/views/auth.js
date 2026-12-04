import { h, field, mount, toast } from "../lib/dom.js";
import { auth } from "../lib/firebase.js";
import { applyActionCode, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signOut } from "firebase/auth";
import { input, select, msg, busy, friendlyAuthError, loadNg, rolePicker } from "./common.js";
import { registerTeacher, registerParent, registerStudent, publicSchools, DEFAULT_STRUCTURE } from "../lib/data.js";
import { validPhone } from "../lib/dates.js";
import { dateSelect } from "../lib/datepick.js";
import { APP_NAME, SINGLE_SCHOOL, SCHOOL_NAME } from "../lib/config.js";
import { PASSWORD_RULES, checkPassword, passwordOk, SIGNUP_ROLES, saveSignupRole, readSignupRole, clearSignupRole } from "../lib/password.js";

const CONSENT_VERSION = "draft-1";
const card = (...k) => h("div", { class: "card authcard" }, h("div", { class: "auth-brand" }, h("img", { src: `${import.meta.env.BASE_URL}assets/icons/logo.webp`, width: 40, height: 42, alt: "" }), h("span", {}, APP_NAME)), ...k);

/** Verification email whose link returns to the portal; falls back to Firebase's plain page if the address is not an authorised domain. */
async function sendVerification(user) {
  const url = location.origin + location.pathname;
  try { await sendEmailVerification(user, { url, handleCodeInApp: false }); }
  catch (e) { if (e?.code === "auth/unauthorized-continue-uri" || e?.code === "auth/invalid-continue-uri") await sendEmailVerification(user); else throw e; }
}
const consentBox = () => h("label", { class: "chk consent" }, h("input", { type: "checkbox", id: "consent" }),
  h("span", {}, "I have read the ", h("a", { href: "../privacy.html", target: "_blank", rel: "noopener" }, "privacy notice (draft)"), " and agree that the school may process this information to run the service, in line with the Nigeria Data Protection Act 2023."));

/** Password box with a Show / Hide button, so people on a phone can see what they typed. */
function passwordBox(props) {
  const i = input({ type: "password", ...props });
  const t = h("button", { class: "pw-toggle", type: "button", "aria-label": "Show password", "aria-pressed": "false", onclick: () => {
    const show = i.type === "password"; i.type = show ? "text" : "password"; t.textContent = show ? "Hide" : "Show";
    t.setAttribute("aria-pressed", String(show)); t.setAttribute("aria-label", show ? "Hide password" : "Show password");
  } }, "Show");
  const el = h("div", { class: "pw-wrap" }, i, t); el.focusId = props.id; return { input: i, el };
}
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Log in and Create account sit side by side on a computer, and as two tabs on a phone. */
export function authView(kind) {
  let view = kind === "register" ? "register" : "login";

  // ---- Log in
  const lEmail = input({ id: "em", type: "email", autocomplete: "email", required: true, inputmode: "email" });
  const lPw = passwordBox({ id: "pw", autocomplete: "current-password", required: true });
  const lOut = h("p", { role: "alert", hidden: true });
  const lGo = h("button", { class: "btn btn-primary btn-block", type: "submit" }, "Log in");
  const loginForm = h("form", { novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); msg(lOut, "");
    if (!lEmail.value.trim() || !lPw.input.value) return msg(lOut, "Enter your email and password.");
    busy(lGo, true, "");
    try { await signInWithEmailAndPassword(auth, lEmail.value.trim(), lPw.input.value); }
    catch (err) { msg(lOut, friendlyAuthError(err)); busy(lGo, false, ""); lGo.textContent = "Log in"; }
  } }, field("Email", lEmail, null, { required: true }), field("Password", lPw.el, null, { required: true }), lOut, lGo);
  const lGoogle = h("button", { class: "btn btn-block", type: "button", onclick: async () => { msg(lOut, ""); try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (err) { msg(lOut, friendlyAuthError(err)); } } }, "Continue with Google");
  const loginPanel = h("section", { class: "auth-panel auth-login", "aria-labelledby": "h-login" },
    h("p", { class: "eyebrow" }, "Already registered?"), h("h1", { id: "h-login" }, "Log in"), h("p", { class: "muted" }, `Sign in to the ${SCHOOL_NAME} portal.`),
    loginForm, h("div", { class: "or" }, "or"), lGoogle, h("p", { class: "links" }, h("a", { href: "#/forgot" }, "Forgot your password?")));

  // ---- Create account
  let role = null;
  const cOut = h("p", { role: "alert", hidden: true });
  const roleCards = SIGNUP_ROLES.map((r) => h("label", { class: "role-card" },
    h("input", { type: "radio", name: "role", value: r.id, onchange: () => { role = r.id; msg(cOut, ""); } }),
    h("span", { class: "role-body" }, h("strong", {}, r.title), h("span", {}, r.text))));
  const cEmail = input({ id: "cem", type: "email", autocomplete: "email", required: true, inputmode: "email", placeholder: "you@example.com" });
  const cPw = passwordBox({ id: "cpw", autocomplete: "new-password", required: true, placeholder: "Choose a password" });
  const cPw2 = passwordBox({ id: "cpw2", autocomplete: "new-password", required: true, placeholder: "Type it again" });
  const ruleItems = PASSWORD_RULES.map((r) => h("li", { "data-ok": "false" }, r.label));
  const showRules = () => checkPassword(cPw.input.value).forEach((r, i) => ruleItems[i].setAttribute("data-ok", String(r.ok)));
  cPw.input.addEventListener("input", showRules);
  const cGo = h("button", { class: "btn btn-primary btn-block", type: "submit" }, "Create account");
  const needRole = () => { if (role) return true; msg(cOut, "Step 1: choose whether you are a parent, a student or staff."); return false; };
  const createForm = h("form", { novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); msg(cOut, "");
    if (!needRole()) return;
    if (!validEmail(cEmail.value.trim())) return msg(cOut, "Enter a valid email address.");
    if (!passwordOk(cPw.input.value)) return msg(cOut, "Your password does not meet all the rules listed under the password box.");
    if (cPw.input.value !== cPw2.input.value) return msg(cOut, "The two passwords do not match.");
    busy(cGo, true, ""); saveSignupRole(role);
    try { const c = await createUserWithEmailAndPassword(auth, cEmail.value.trim(), cPw.input.value); await sendVerification(c.user); }
    catch (err) { msg(cOut, friendlyAuthError(err)); busy(cGo, false, ""); cGo.textContent = "Create account"; }
  } },
    h("fieldset", { class: "step" }, h("legend", {}, h("span", { class: "sec-n" }, "1"), "I am a\u2026"), h("div", { class: "role-cards" }, roleCards)),
    h("div", { class: "step" }, h("div", { class: "step-h" }, h("span", { class: "sec-n" }, "2"), h("strong", {}, "Your sign-in details")),
      field("Email", cEmail, "Use an email you can open now. We send a confirmation link to it.", { required: true }),
      field("Password", cPw.el, null, { required: true }),
      h("ul", { class: "pw-rules", "aria-label": "Password rules" }, ruleItems),
      field("Confirm password", cPw2.el, null, { required: true })),
    h("div", { class: "step step-next" }, h("div", { class: "step-h" }, h("span", { class: "sec-n" }, "3"), h("strong", {}, "Confirm your email, then finish registering")),
      h("p", { class: "hint" }, "After you press the button we email you a link. Open it, then come back here to fill in your details.")),
    cOut, cGo);
  const cGoogle = h("button", { class: "btn btn-block", type: "button", onclick: async () => { msg(cOut, ""); if (!needRole()) return; saveSignupRole(role); try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (err) { msg(cOut, friendlyAuthError(err)); } } }, "Sign up with Google");
  const createPanel = h("section", { class: "auth-panel auth-create", "aria-labelledby": "h-create" },
    h("p", { class: "eyebrow" }, "New here?"), h("h1", { id: "h-create" }, "Create an account"), h("p", { class: "muted" }, "Takes about two minutes."),
    createForm, h("div", { class: "or" }, "or"), cGoogle);

  // ---- Frame: tabs (phone) + panels
  const wrap = h("div", { class: "auth-wrap", "data-view": view });
  const tabs = ["login", "register"].map((k) => h("button", { type: "button", role: "tab", class: "auth-tab", "aria-selected": String(view === k), onclick: () => {
    view = k; wrap.dataset.view = k; tabs.forEach((t, i) => t.setAttribute("aria-selected", String(["login", "register"][i] === k)));
    try { window.history.replaceState(null, "", `#/${k}`); } catch { /* the hash is only a bookmark */ }
  } }, k === "login" ? "Log in" : "Create account"));
  wrap.append(h("div", { class: "auth-tabs", role: "tablist", "aria-label": "Log in or create an account" }, tabs), h("div", { class: "auth-grid" }, loginPanel, createPanel));
  const c = card(wrap, servicesBlock()); c.classList.add("authwide"); return c;
}

/** Other KBI services, one tap from the sign-in page. */
const SERVICES = [["Fees & Accounts", "Pay and track school fees", "https://fees.kbischools.com.ng/"]];
const servicesBlock = () => h("div", { class: "services" }, h("h2", {}, "Other KBI services"),
  SERVICES.map(([t, d, u]) => h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, t, h("span", {}, d))), h("a", { href: "../documents.html" }, "Documents & forms", h("span", {}, "Prospectus, forms and policies")), h("a", { href: "../" }, "KBI Schools website", h("span", {}, "Back to the main site")));

export function forgotView() {
  const email = input({ id: "fe", type: "email", autocomplete: "email" }); const out = h("p", { role: "status", hidden: true });
  return card(h("h1", {}, "Reset your password"), h("p", { class: "muted" }, "We will email you a link to choose a new password."),
    h("form", { novalidate: true, onsubmit: async (e) => { e.preventDefault(); try { await sendPasswordResetEmail(auth, email.value.trim()); msg(out, "If that email has an account, a reset link is on its way. Check your inbox and spam folder.", "ok"); } catch (err) { msg(out, friendlyAuthError(err)); } } },
      field("Email", email), out, h("button", { class: "btn btn-primary btn-block", type: "submit" }, "Send reset link")),
    h("p", { class: "links" }, h("a", { href: "#/login" }, "Back to log in")));
}

/** Landing page for the verification link. The code is only used when the person taps the button, so a mail scanner or link preview that merely opens the page cannot use it up. */
export function emailActionView(oobCode, onDone) {
  const out = h("p", { role: "status", hidden: true });
  const go = h("button", { class: "btn btn-primary btn-block", type: "button", onclick: async () => {
    busy(go, true, "Confirm my email");
    try { await applyActionCode(auth, oobCode); msg(out, "Your email is verified.", "ok"); go.hidden = true; mount(host, card(h("h1", {}, "Email verified"), h("p", {}, "Thank you. You can now open the portal."), h("button", { class: "btn btn-primary btn-block", type: "button", onclick: onDone }, "Continue to the portal"))); }
    catch (e) { busy(go, false, "Confirm my email"); msg(out, e?.code === "auth/expired-action-code" || e?.code === "auth/invalid-action-code" ? "This link has expired or was already used. Go back to the portal and press \"I have verified my email\"; if that does not work, log in and ask for a new link." : friendlyAuthError(e)); }
  } }, "Confirm my email");
  const host = h("div", {});
  mount(host, card(h("h1", {}, "Confirm your email"), h("p", {}, "Press the button to finish verifying your email address."), out, go, h("p", { class: "links" }, h("a", { href: location.pathname }, "Back to the portal"))));
  return host;
}

export function verifyView(user, onDone) {
  const out = h("p", { role: "status", hidden: true });
  let done = false, timer = null;
  const check = async (manual) => {
    if (done) return;
    try { await user.reload(); } catch (e) { if (manual) msg(out, friendlyAuthError(e)); return; }
    if (user.emailVerified) { done = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); try { await user.getIdToken(true); } catch (e) { /* the page reloads next */ } onDone(); }
    else if (manual) msg(out, "Not verified yet. Open the newest email from us and tap its link. If the link says it has expired or was already used, you may be verified already: wait a few seconds and this page continues by itself.", "error");
  };
  const onVisible = () => { if (document.visibilityState === "visible") check(false); };
  timer = window.setInterval(() => check(false), 4000);
  document.addEventListener("visibilitychange", onVisible);
  return card(h("h1", {}, "Check your email"), h("p", {}, "We sent a verification link to ", h("strong", {}, user.email), ". Open the newest email and tap the link. This page continues by itself once you are verified."),
    h("p", { class: "muted" }, "Sent it more than once? Only the newest link works. If a link says it has expired or was already used, come back here and press the first button."),
    out,
    h("div", { class: "stack" },
      h("button", { class: "btn btn-primary", type: "button", onclick: () => check(true) }, "I have verified my email"),
      h("button", { class: "btn", type: "button", onclick: async () => { try { await sendVerification(user); msg(out, "Sent again. Use only the newest email. Check your inbox and spam folder.", "ok"); } catch (e) { msg(out, friendlyAuthError(e)); } } }, "Send the link again"),
      h("button", { class: "btn", type: "button", onclick: () => { done = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); signOut(auth); } }, "Use a different account")));
}

export function waitingView(kind, user) {
  const t = { pending: ["Waiting for approval", "Your school's admin must approve you before you can see any school data. Ask them to open Teachers and approve your request."],
    rejected: ["Request not approved", "Your school's admin did not approve this request. Speak to them if you think this is a mistake."],
    removed: ["Admin access removed", "The platform owner has replaced the admin of this school. Contact the platform owner if you think this is a mistake."],
    school: ["School waiting for verification", "The platform owner has not verified your school yet. Teachers can find your school only after it is verified. You can set up classes and subjects meanwhile."] }[kind];
  return card(h("h1", {}, t[0]), h("p", {}, t[1]), h("button", { class: "btn", type: "button", onclick: () => signOut(auth) }, "Log out"));
}

/** After verification, before a profile exists: choose a role and complete it. */
export function onboardingView(user, onDone) {
  const host = h("div", {});   const pick = () => { clearSignupRole(); mount(host, card(h("h1", {}, "Who are you?"),
    h("div", { class: "stack" },
      h("button", { class: "btn btn-primary", type: "button", onclick: () => parentForm("parent") }, "I am a parent"),
      h("button", { class: "btn btn-primary", type: "button", onclick: () => parentForm("student") }, "I am a student"),
      h("button", { class: "btn", type: "button", onclick: () => teacherForm() }, `I am a teacher at ${SCHOOL_NAME}`),
      h("button", { class: "btn btn-quiet", type: "button", onclick: () => signOut(auth) }, "Log out")))); };
  /** A numbered block of a long form, so people can see what is asked and in what order. */
  const section = (n, title, hint, ...kids) => h("section", { class: "form-section" }, h("header", {}, h("span", { class: "sec-n" }, n), h("div", {}, h("h2", {}, title), hint ? h("p", { class: "hint" }, hint) : null)), ...kids);
  const formCard = (title, intro, ...kids) => { const c = card(h("p", { class: "eyebrow" }, "Step 3 of 3: finish registering"), h("h1", {}, title), h("p", { class: "muted" }, intro), h("p", { class: "req-note" }, "Fields marked ", h("span", { class: "req" }, "*"), " are required."), ...kids); c.classList.add("formcard"); return c; };
  const personal = (nameHint = "Surname first, e.g. ADEBAYO Temitope") => {
    const name = input({ id: "pn", placeholder: nameHint, autocomplete: "name" }); const phone = input({ id: "pp", type: "tel", placeholder: "08031234567 or +2348031234567", autocomplete: "tel" }); const dob = dateSelect({ id: "pd", label: "Date of birth", from: new Date().getFullYear() - 80, to: new Date().getFullYear() - 16 });
    return { name, phone, dob, el: [field("Full name (surname first)", name, "Surname first, as it appears on your records.", { required: true }), field("Phone number", phone, "A number the school can reach you on.", { required: true }), field("Date of birth", dob, null, { required: true })] };
  };
  const checkPersonal = (p, out) => {
    if (!p.name.value.trim()) return msg(out, "Enter your full name."), null;
    if (!validPhone(p.phone.value)) return msg(out, "Enter a valid Nigerian phone number."), null;
    const dob = p.dob.value; if (!dob) return msg(out, p.dob.partial ? "Choose the day, month and year of your date of birth." : "Choose your date of birth."), null;
    if (!document.getElementById("consent").checked) return msg(out, "Please tick the consent box to continue."), null;
    return { name: p.name.value.trim(), phone: p.phone.value.replace(/[\s-]/g, ""), dob };
  };
  const consent = () => ({ version: CONSENT_VERSION, at: new Date().toISOString() });
  const back = h("button", { class: "btn btn-quiet", type: "button", onclick: pick }, "Back");

  async function teacherForm() {
    const schools = await publicSchools().catch(() => []); const out = h("p", { role: "alert", hidden: true });
    const chosen = schools[0];
    if (!chosen) return mount(host, card(h("h1", {}, "Not ready yet"), h("p", { class: "muted" }, `${SCHOOL_NAME} has not been set up on the portal yet. Please try again later or contact the school office.`), back));
    const picker = rolePicker(chosen.structure || DEFAULT_STRUCTURE);
    const p = personal(); const go = h("button", { class: "btn btn-primary", type: "submit" }, "Send request");
    mount(host, formCard("Join as staff", `Your request goes to the school admin at ${SCHOOL_NAME}. You see school data once they approve you.`, h("form", { novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); msg(out, "");
      const r = picker.get(); if (!r.classTeacher && !r.assignments.length) return msg(out, "Choose a class you are class teacher for, or subjects and classes you teach.");
      const a = checkPersonal(p, out); if (!a) return;
      busy(go, true, "Send request");
      try { await registerTeacher({ user, teacher: a, schoolId: chosen.id, requested: { classTeacher: r.classTeacher, assignments: r.assignments }, consent: consent() }); clearSignupRole(); onDone(); }
      catch (err) { msg(out, friendlyAuthError(err)); busy(go, false, "Send request"); }
    } }, section("1", "Your details", "So the admin knows who is asking.", p.el), section("2", "What you do at school", "Choose the class you look after and the subjects you teach. The admin can change this when approving you.", picker.el), section("3", "Consent", null, consentBox()), out, h("div", { class: "stack" }, go, back))));
  }

  function parentForm(role = "parent") {
    const isStudent = role === "student";
    const out = h("p", { role: "alert", hidden: true }); const name = input({ id: "pn", autocomplete: "name" }); const phone = input({ id: "pp", type: "tel" });
    const go = h("button", { class: "btn btn-primary", type: "submit" }, "Continue");
    mount(host, formCard(isStudent ? "Join as a student" : "Join as a parent", isStudent ? "On the next screen you link your own record with your admission number and the access code from the school." : "On the next screen you link your child with the access code from the school.",
      h("form", { novalidate: true, onsubmit: async (e) => {
        e.preventDefault(); if (!name.value.trim()) return msg(out, "Enter your name."); if (!document.getElementById("consent").checked) return msg(out, "Please tick the consent box to continue.");
        busy(go, true, "Continue"); try { await (isStudent ? registerStudent : registerParent)({ user, name: name.value.trim(), phone: phone.value.replace(/[\s-]/g, ""), consent: consent() }); clearSignupRole(); onDone(); } catch (err) { msg(out, friendlyAuthError(err)); busy(go, false, "Continue"); }
      } }, section("1", "Your details", null, field(isStudent ? "Your full name" : "Your name", name, null, { required: true }), field("Phone", phone, "Optional. Used only if the school needs to reach you.", { optional: true })), section("2", "Consent", null, consentBox()), out, h("div", { class: "stack" }, go, back))));
  }
  const chosenRole = readSignupRole();
  if (chosenRole === "teacher") teacherForm(); else if (chosenRole === "parent" || chosenRole === "student") parentForm(chosenRole); else pick();
  return host;
}
