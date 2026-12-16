/** School calendar: everyone reads it; the admin adds, removes and loads the Oyo State session calendar. */
import { h, mount, toast, empty, skeleton, field, formDialog, confirmDialog } from "../lib/dom.js";
import { roleOf } from "../lib/store.js";
import { addHoliday } from "../lib/data.js";
import { friendlyAuthError } from "./common.js";
import * as E from "../lib/events.js";

const isAdmin = () => roleOf() === "owner" || roleOf() === "admin";

/** Copies the calendar to the school website's public record. A failure never undoes the change made here; the admin is told instead. */
export async function publishToWebsite(quiet) {
  try { return await E.syncPublicCalendar(await E.listEvents()); }
  catch { if (!quiet) toast("Saved here, but the school website could not be updated yet. Publish the latest Firestore rules, then open this page again.", "error"); return "failed"; }
}

export function calendarList(list, { canEdit, refresh }) {
  const items = E.arrange(list); if (!items.length) return empty("No dates yet", canEdit ? "Add an event, or load the Oyo State 2026/2027 session calendar." : "The school has not published its calendar yet.");
  const label = { now: "On now", next: "Next up", past: "Done" };
  return h("div", { class: "cal" }, items.map((e) => h("article", { class: "calrow", "data-kind": e.kind, "data-state": e.state },
    h("div", { class: "calmark", "aria-hidden": "true" }), h("div", { class: "calbody" }, h("strong", {}, e.title), h("div", { class: "hint" }, E.rangeText(e.start, e.end), e.note ? ` · ${e.note}` : "")),
    h("div", { class: "calside" }, h("span", { class: "chip" }, E.KINDS[e.kind] || "Event"), label[e.state] ? h("span", { class: `chip st-${e.state}` }, label[e.state]) : null,
    canEdit ? h("button", { class: "btn btn-sm", "aria-label": `Edit ${e.title}`, onclick: () => eventDialog(refresh, e) }, "Edit") : null,
    canEdit ? h("button", { class: "btn btn-sm btn-danger-quiet", "aria-label": `Delete ${e.title}`, onclick: async () => { if (await confirmDialog({ title: "Delete this date?", confirmLabel: "Delete", danger: true })) { await E.removeEvent(e.id); await publishToWebsite(); refresh(); } } }, "Delete") : null))));
}

export async function calendarView(host) {
  mount(host, h("h1", {}, "School calendar"), skeleton(4)); const admin = isAdmin();
  const redraw = () => calendarView(host);
  try {
    const list = await E.listEvents();
    if (admin) publishToWebsite(true);
    const hasOyo = E.OYO_2026_2027.every((o) => list.some((x) => x.id === o.id));
    mount(host, h("div", { class: "toolbar" }, h("h1", { class: "grow" }, "School calendar"), admin ? h("button", { class: "btn btn-primary add-date", onclick: () => eventDialog(redraw) }, "Add a date") : null),
      admin ? h("p", { class: "hint" }, "Everything on this page also shows on the school website's calendar, as a timeline of what is on now and what is coming.") : null,
      admin && !hasOyo ? h("div", { class: "banner banner-info" }, h("p", {}, "Load the Oyo State Ministry of Education 2026/2027 session calendar (terms, open days, mid-term breaks and vacations). Mid-term break days are also marked as holidays in the attendance register."),
        h("button", { class: "btn btn-primary", onclick: async (ev) => { ev.currentTarget.disabled = true; try { await E.seedOyoCalendar(); for (const e of E.OYO_2026_2027.filter((x) => x.kind === "break")) for (const d of E.weekdaysBetween(e.start, e.end)) await addHoliday(d, e.title); await publishToWebsite(); toast("Calendar loaded"); redraw(); } catch (err) { toast(friendlyAuthError(err), "error"); ev.currentTarget.disabled = false; } } }, "Load 2026/2027 calendar")) : null,
      calendarList(list, { canEdit: admin, refresh: redraw }));
  } catch (e) { mount(host, h("h1", {}, "School calendar"), empty("Cannot load the calendar", friendlyAuthError(e))); }
}

function eventDialog(done, existing) {
  formDialog(existing ? "Edit date" : "Add a date", (close) => {
    const out = h("p", { role: "alert", hidden: true }); const title = h("input", { id: "et", maxlength: 120, value: existing?.title || "" }), start = h("input", { id: "es", type: "date", value: existing?.start || "" }), end = h("input", { id: "ee", type: "date", value: existing?.end || "" }), note = h("input", { id: "en", maxlength: 160, value: existing?.note || "" });
    const kind = h("select", { id: "ek" }, Object.entries(E.KINDS).map(([v, l]) => h("option", { value: v, selected: v === (existing?.kind || "event") }, l)));
    return h("form", { novalidate: true, onsubmit: async (e) => { e.preventDefault(); if (!title.value.trim() || !start.value) { out.hidden = false; out.textContent = "Add a name and a start date."; return; } if (end.value && end.value < start.value) { out.hidden = false; out.textContent = "The end date is before the start date."; return; }
      try { await E.saveEvent({ ...(existing ? { id: existing.id, source: existing.source } : {}), title: title.value.trim(), kind: kind.value, start: start.value, end: end.value, note: note.value.trim() }); await publishToWebsite(); toast(existing ? "Date updated" : "Date added"); close(); done(); } catch (err) { out.hidden = false; out.textContent = friendlyAuthError(err); } } },
      field("What is happening", title), field("Type", kind), field("Starts", start), field("Ends (optional)", end, "Leave empty for a single day."), field("Note (optional)", note), out,
      h("div", { class: "stack-row" }, h("button", { class: "btn btn-primary", type: "submit" }, existing ? "Save" : "Add"), h("button", { class: "btn", type: "button", onclick: () => close() }, "Cancel")));
  });
}

/** Read-only calendar for the parent and student screens. */
export async function calendarPanel(sid) {
  const wrap = h("div", {}, skeleton(3));
  try { mount(wrap, calendarList(await E.listEvents(sid), { canEdit: false })); } catch (e) { mount(wrap, empty("Cannot load", friendlyAuthError(e))); }
  return wrap;
}
