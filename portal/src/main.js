import { h, mount, empty, toast } from "./lib/dom.js";
import { initTheme } from "./lib/theme.js";
import { configured, auth } from "./lib/firebase.js";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { state, roleOf } from "./lib/store.js";
import { APP_NAME } from "./lib/config.js";
import { loadProfile, loadSchool, tryBootstrapOwner, ownerSchools, syncPublicDirectory } from "./lib/data.js";
import { authView, forgotView, verifyView, emailActionView, waitingView, onboardingView } from "./views/auth.js";
import { overviewView, teachersView, setupView } from "./views/admin.js";
import { studentsView, stopStudents } from "./views/students.js";
import { attendanceView, stopAttendance } from "./views/attendance.js";
import { scoresView, stopScores } from "./views/scores.js";
import { calendarView } from "./views/calendar.js";
import { noticesView, notesView, assignmentsView, timetableView } from "./views/classroom.js";
import { reportsView, stopReports } from "./views/reports.js";
import { parentView } from "./views/parent.js";
import { progressView } from "./views/progress.js";
import { ownerSchoolsView, auditView, ownerPanel } from "./views/owner.js";

const ICONS = { home: "M3 11l9-8 9 8M5 10v10h14V10", school: "M3 21h18M5 21V9l7-5 7 5v12M10 21v-6h4v6", people: "M16 11a3 3 0 100-6 3 3 0 000 6zM8 12a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5", check: "M4 4h16v16H4zM8 12l3 3 5-6", sheet: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7", log: "M4 6h16M4 12h16M4 18h10", gear: "M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-1V5H9v2L7 8 5 7l-2 4 2 1v2l-2 1 2 4 2-1 2 1v2h6v-2l2-1 2 1 2-4-2-1z", child: "M12 8a3 3 0 100-6 3 3 0 000 6zM5 21c0-4 3-7 7-7s7 3 7 7", report: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h4", chart: "M4 20V10M10 20V4M16 20v-7M22 20H2" };
const NAV = {
  owner: [["#/owner/schools", "Set up", "school"]],
  admin: [["#/admin", "Overview", "home"], ["#/admin/students", "Students", "people"], ["#/admin/teachers", "Teachers", "school"], ["#/admin/attendance", "Attendance", "check"], ["#/admin/scores", "Scores", "sheet"], ["#/admin/assignments", "Assignments", "sheet"], ["#/admin/notes", "Lesson notes", "log"], ["#/admin/notices", "Notices", "log"], ["#/admin/timetable", "Timetable", "check"], ["#/admin/calendar", "Calendar", "check"], ["#/admin/progress", "Progress", "chart"], ["#/admin/reports", "Reports", "report"], ["#/admin/setup", "Setup", "gear"], ["#/admin/audit", "Audit", "log"]],
  teacher: [["#/teacher/attendance", "Attendance", "check"], ["#/teacher/scores", "Scores", "sheet"], ["#/teacher/assignments", "Assignments", "sheet"], ["#/teacher/notes", "Lesson notes", "log"], ["#/teacher/notices", "Notices", "log"], ["#/teacher/timetable", "Timetable", "check"], ["#/teacher/calendar", "Calendar", "check"], ["#/teacher/progress", "Progress", "chart"], ["#/teacher/reports", "Reports", "report"], ["#/teacher/students", "Students", "people"]],
  parent: [["#/parent", "My child", "child"]],
  student: [["#/student", "My record", "child"]],
};
const $ = (s) => document.querySelector(s); const view = $("#view"), shell = $("#shell");
const svg = (d) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); s.append(p); return s; };
function navRole() { return state.isOwner && state.schoolId ? "admin" : roleOf(); }
// Subject teachers do not see Reports; report cards belong to the class teacher of the class.
const navItems = (role) => (role === "admin" && state.isOwner ? [...NAV.admin, ["#/admin/owner", "Owner", "gear"]] : role === "teacher" && !state.profile?.classTeacherKey ? NAV.teacher.filter((n) => n[1] !== "Reports") : NAV[role] || []);
const GROUP = { Overview: "School", Students: "School", Teachers: "School", "Set up": "School", Setup: "Manage", Audit: "Manage", Owner: "Manage", "My child": "Family", "My record": "Family" };
const groupOf = (label) => GROUP[label] || "Teaching";
const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((x) => x[0] || "").join("").toUpperCase();
const ROLE_LABEL = { owner: "School owner", admin: "School admin", teacher: "Teacher", parent: "Parent", student: "Student" };
function buildNav() {
  const items = navItems(navRole()); const tabs = items.slice(0, 5); const more = items.length > 5;
  const link = ([href, label, ic]) => h("a", { href }, svg(ICONS[ic]), h("span", {}, label));
  const groups = [...new Set(items.map((n) => groupOf(n[1])))];
  $("#side-nav").replaceChildren(...groups.map((g) => h("div", { class: "nav-group" }, groups.length > 1 ? h("span", { class: "nav-label" }, g) : null, items.filter((n) => groupOf(n[1]) === g).map(link))));
  $("#tab-nav").replaceChildren(...(more ? tabs.slice(0, 4) : tabs).map(link));
  if (more) $("#tab-nav").append(h("a", { href: "#/more" }, svg(ICONS.gear), h("span", {}, "More")));
  const sc = state.school; const ss = $("#side-school");
  if (sc) { ss.hidden = false; mount(ss, h("span", { class: "ss-logo", "aria-hidden": "true" }, initials(sc.name)), h("span", { class: "ss-text" }, h("strong", {}, sc.name), h("small", {}, ROLE_LABEL[navRole()] || ""))); } else ss.hidden = true;
  const p = state.profile;
  mount($("#side-foot"), h("div", { class: "me" }, h("span", { class: "avatar", "aria-hidden": "true" }, initials(p?.name || state.user?.email)), h("span", { class: "me-text" }, h("strong", {}, p?.name || state.user?.email || ""), h("small", {}, ROLE_LABEL[navRole()] || ""))),
    h("button", { class: "btn btn-sm btn-ghost btn-block", type: "button", onclick: () => signOut(auth) }, "Log out"));
}
function stopAll() { stopStudents(); stopAttendance(); stopScores(); stopReports(); }
function setBare(on) { shell.classList.toggle("bare", on); $("#signout").hidden = on; }
addEventListener("scroll", () => shell.classList.toggle("scrolled", window.scrollY > 4), { passive: true });

async function route() {
  stopAll(); const full = location.hash || "#/login"; const [, a, b, c] = full.split("/"); const path = `#/${a || ""}${b ? "/" + b : ""}`;
  if (!state.user) { setBare(true); document.title = APP_NAME; return mount(view, a === "register" ? authView("register") : a === "forgot" ? forgotView() : authView("login")); }
  if (!state.profile && !state.isOwner) return; // onboarding handled by boot
  const role = navRole(); const items = navItems(role);
  if (full === "#/more") { $("#page-title").textContent = "More"; return mount(view, h("h1", {}, "More"), h("div", { class: "more-grid" }, items.map(([href, label, ic]) => h("a", { class: "more-tile", href }, svg(ICONS[ic] || ICONS.log), h("span", {}, label))))); }
  if (!items.some((n) => n[0] === path)) { location.hash = items[0][0]; return; }
  $("#school-name").textContent = state.school?.name || (state.isOwner ? "School owner" : "");
  document.querySelectorAll("#side-nav a,#tab-nav a").forEach((x) => { const on = x.getAttribute("href") === path; on ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"); });
  const title = items.find((n) => n[0] === path)?.[1] || APP_NAME; $("#page-title").textContent = title; document.title = `${title} | ${APP_NAME}`;
  try {
    if (role === "parent") return await parentView(view);
    if (role === "student") return await parentView(view, "student");
    if (state.isOwner && !state.schoolId) return await ownerSchoolsView(view, manageSchool);
    const sec = b || ""; const tab = c;
    if (sec === "owner" && state.isOwner) return await ownerPanel(view);
    if (sec === "audit") return await auditView(view);
    if (a === "admin" || state.isOwner) { if (sec === "") return await overviewView(view); if (sec === "teachers") return await teachersView(view); if (sec === "setup") return await setupView(view); }
    if (sec === "notices") return await noticesView(view); if (sec === "notes") return await notesView(view); if (sec === "assignments") return await assignmentsView(view); if (sec === "timetable") return await timetableView(view); if (sec === "calendar") return await calendarView(view);
    if (sec === "students") return studentsView(view); if (sec === "attendance") return await attendanceView(view, tab || "register"); if (sec === "scores") return await scoresView(view); if (sec === "reports") return await reportsView(view); if (sec === "progress") return await progressView(view);
  } catch (e) { console.error(e); mount(view, empty("Something went wrong", e?.message || "Try again.")); }
}
async function manageSchool(sc) { state.schoolId = sc.id; state.school = sc; buildNav(); location.hash = "#/admin"; route(); }

async function boot() {
  initTheme($("#theme")); $("#signout").addEventListener("click", () => signOut(auth));
  const net = () => { $("#net span").textContent = navigator.onLine ? "Online" : "Offline"; $("#net").dataset.offline = navigator.onLine ? "" : "1"; }; addEventListener("online", net); addEventListener("offline", net); net();
  if (!configured) { setBare(true); return mount(view, h("div", { class: "card authcard" }, h("h1", {}, "Not connected yet"), h("p", {}, "This copy of the KBI Portal has no Firebase settings. Follow portal/docs/SETUP.md, add the six repository secrets, then run the deployment again."))); }
  const q = new window.URLSearchParams(location.search);
  if (q.get("mode") === "verifyEmail" && q.get("oobCode")) { setBare(true); return mount(view, emailActionView(q.get("oobCode"), () => location.assign(location.pathname))); }
  addEventListener("hashchange", route);
  onAuthStateChanged(auth, async (user) => {
    Object.assign(state, { user, profile: null, school: null, isOwner: false, schoolId: null });
    if (!user) { setBare(true); return route(); }
    const passwordUser = user.providerData.every((p) => p.providerId === "password");
    if (passwordUser && !user.emailVerified) { setBare(true); return mount(view, verifyView(user, () => location.reload())); }
    try {
      let p = await loadProfile(user.uid);
      if (!p) { if (await tryBootstrapOwner(user)) p = await loadProfile(user.uid); }
      if (!p) { setBare(true); return mount(view, onboardingView(user, () => location.reload())); }
      state.profile = p; state.isOwner = p.role === "owner";
      if (p.role === "admin" && p.status !== "active") { setBare(true); return mount(view, waitingView("removed")); }
      if (p.role === "teacher" && p.status !== "active") { setBare(true); return mount(view, waitingView(p.status === "rejected" ? "rejected" : "pending")); }
      if ((p.role === "admin" || p.role === "teacher") && p.schoolId) state.school = await loadSchool(p.schoolId);
      if (state.isOwner) { const [sc] = await ownerSchools(); if (sc) { state.schoolId = sc.id; state.school = sc; } }
      if (state.school && (p.role === "admin" || state.isOwner)) syncPublicDirectory(state.school).catch(() => {});
      if (p.role === "teacher" && state.school?.status === "pending") state.school.banner = true;
    } catch (e) { setBare(true); return mount(view, empty("Cannot load your account", e?.message || "Check your connection and try again.")); }
    setBare(false); buildNav(); if (!location.hash || /^#\/(login|register|forgot)/.test(location.hash)) location.hash = navItems(navRole())[0][0]; route();
  });
}
boot();
if ("serviceWorker" in navigator) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
