/** What a teacher's saved access should be for the school's current classes and arms.
 *  Access is stored on the teacher's account when the admin saves it (the security rules read it), so it goes stale when arms are added later:
 *  "SS2" saved before SS2 had arms never matches students filed under SS2 Science. This works out the up-to-date version. */
import { armKeysOf } from "./scope.js";
import { classKey } from "./students.js";
import { armsOf } from "./structure.js";

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

export function plannedAccess(t, structure) {
  const armsFor = (name) => armsOf((structure.classes || []).find((c) => c.name === name));
  const seen = new Set(); const assignments = [];
  for (const a of t.assignmentsList || []) for (const arm of a.arm ? [a.arm] : armsFor(a.class)) { const id = `${a.subject}|${a.class}|${arm}`; if (!seen.has(id)) { seen.add(id); assignments.push({ ...a, arm }); } }
  const ct = t.classTeacher || null; const whole = Boolean(ct?.whole);
  const armKeys = whole ? armKeysOf(structure, ct.class) : [];
  const keys = new Set(assignments.map((a) => classKey(a.class, a.arm)));
  if (ct) (whole ? armKeys : [classKey(ct.class, ct.arm)]).forEach((k) => keys.add(k));
  return { assignments, classTeacher: ct, changed: !sameSet([...keys], t.classKeys || []) || !sameSet(armKeys, t.classTeachKeys || []) };
}
