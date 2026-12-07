/** "A class" in the portal is either one arm (key "SS1|Science") or, while the school groups arms together, a whole level (key "SS1"). */
import { classKey } from "./students.js";
export const levelOf = (k) => String(k).split("|")[0];
export const isLevel = (k) => !String(k).includes("|");
/** Arm keys of a level, from the school structure: SS1 gives SS1|Science, SS1|Arts, SS1|Commercial. */
export const armKeysOf = (structure, level) => (structure.classes.find((c) => c.name === level)?.arms?.length ? structure.classes.find((c) => c.name === level).arms : [""]).map((a) => classKey(level, a));
/** Does this student belong to the chosen scope? keys (a teacher's own arms) beats key; a level means every arm. */
export const inScope = (stu, key, keys) => (keys?.length ? keys.includes(stu.classKey) : isLevel(key) ? stu.class === key : stu.classKey === key);
/** Joins the sheets of several arms for one subject into one sheet. Students are unique, so their scores never clash. */
export function mergeSheets(subject, sheets) {
  const have = sheets.filter(Boolean); if (have.length <= 1 && sheets.length <= 1) return have[0] || null; if (!have.length) return null;
  const scores = {}; have.forEach((sh) => Object.entries(sh.scores || {}).forEach(([t, per]) => Object.assign((scores[t] ||= {}), per)));
  return { subject, scores, bonus: have.every((sh) => sh.bonus !== false), teacher: have.find((sh) => sh.teacher)?.teacher || "" };
}
export async function loadScopedSheet(loadSheet, session, subject, key, keys, structure) {
  const ks = keys?.length ? keys : isLevel(key) ? armKeysOf(structure, key) : [key];
  return mergeSheets(subject, await Promise.all(ks.map((k) => loadSheet(session, subject, k).catch(() => null))));
}
