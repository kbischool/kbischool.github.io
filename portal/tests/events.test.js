import { describe, it, expect, vi } from "vitest";
vi.mock("../src/lib/firebase.js", () => ({ db: {}, auth: { currentUser: { uid: "u" } } }));
vi.mock("firebase/firestore", () => ({ collection: vi.fn(), doc: vi.fn(), getDocs: vi.fn(), setDoc: vi.fn(), deleteDoc: vi.fn(), getDoc: vi.fn(), updateDoc: vi.fn(), query: vi.fn(), limit: vi.fn(), serverTimestamp: vi.fn() }));
const E = await import("../src/lib/events.js");
const F = await import("../src/lib/files.js");

describe("school calendar", () => {
  it("carries every date of the Oyo State 2026/2027 circular", () => {
    const by = (k) => E.OYO_2026_2027.filter((e) => e.kind === k);
    expect(by("term").map((e) => e.start)).toEqual(["2026-09-14", "2027-01-04", "2027-04-26", "2027-09-13"]);
    expect(by("open").map((e) => e.start)).toEqual(["2026-10-28", "2027-02-17", "2027-06-09"]);
    expect(by("break").map((e) => [e.start, e.end])).toEqual([["2026-10-29", "2026-10-30"], ["2027-02-18", "2027-02-19"], ["2027-06-10", "2027-06-11"]]);
    expect(by("vacation").map((e) => [e.start, e.end])).toEqual([["2026-12-14", "2027-01-01"], ["2027-04-05", "2027-04-23"], ["2027-08-02", "2027-09-10"]]);
    expect(new Set(E.OYO_2026_2027.map((e) => e.id)).size).toBe(E.OYO_2026_2027.length);
  });
  it("lists weekdays only", () => {
    expect(E.weekdaysBetween("2026-10-29", "2026-10-30")).toEqual(["2026-10-29", "2026-10-30"]);
    expect(E.weekdaysBetween("2026-10-30", "2026-11-02")).toEqual(["2026-10-30", "2026-11-02"]);
  });
  it("marks what is on now and what is next", () => {
    const a = E.arrange(E.OYO_2026_2027, "2026-12-06"); const st = Object.fromEntries(a.map((e) => [e.title, e.state]));
    expect(st["1st Term resumption"]).toBe("now"); expect(st["1st Term Open Day"]).toBe("past"); expect(st["Vacation after 1st Term"]).toBe("next");
  });
  it("writes dates in plain words", () => {
    expect(E.rangeText("2026-09-14")).toBe("Mon 14 Sep 2026");
    expect(E.rangeText("2026-10-29", "2026-10-30")).toBe("Thu 29 Oct to Fri 30 Oct 2026");
  });
});

describe("calendar on the school website", () => {
  it("publishes only what the website shows, in date order", () => {
    const out = E.publicCalendar([
      { id: "b", title: "Open day", kind: "open", start: "2027-02-17", end: "", note: "Oyo State calendar", source: "oyo", createdBy: "u" },
      { id: "a", title: "Term", kind: "term", start: "2026-09-14", end: "2026-12-11", note: "13 weeks" },
      { id: "x", title: "", kind: "term", start: "2026-09-14" },
      { id: "y", title: "Bad", kind: "weird", start: "not-a-date" },
      { id: "z", title: "Odd", kind: "party", start: "2026-11-01", end: "2026-10-01" }
    ]);
    expect(out.map((e) => e.id)).toEqual(["a", "z", "b"]);
    expect(out[0]).toEqual({ id: "a", title: "Term", kind: "term", start: "2026-09-14", end: "2026-12-11", note: "13 weeks" });
    expect(out[1]).toMatchObject({ kind: "event", end: "2026-11-01" });
    expect(out[2]).toMatchObject({ end: "2027-02-17", note: "" });
    expect(Object.keys(out[2]).sort()).toEqual(["end", "id", "kind", "note", "start", "title"]);
  });
});

describe("attachments", () => {
  it("accepts documents and photos, refuses other types and big documents", () => {
    expect(F.checkFile({ name: "notes.pdf", size: 300000, type: "application/pdf" })).toBe("");
    expect(F.checkFile({ name: "virus.exe", size: 10, type: "" })).toMatch(/not a supported/);
    expect(F.checkFile({ name: "big.pdf", size: 3e6, type: "application/pdf" })).toMatch(/Google Drive/);
    expect(F.checkFile({ name: "pic.jpg", size: 3e6, type: "image/jpeg" })).toBe("");
  });
  it("formats sizes", () => { expect(F.fmtSize(250000)).toBe("250 KB"); expect(F.fmtSize(1500000)).toBe("1.5 MB"); });
});
