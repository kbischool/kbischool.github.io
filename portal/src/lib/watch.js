/** Listens to one query per key and reports the combined list only once EVERY key has answered, then again on each change.
 *  Reporting after the first answer made "read once" callers see just one class of a multi-class teacher. */
export function watchMany(keys, subscribe, cb, onErr) {
  const parts = new Map();
  const offs = keys.map((k) => subscribe(k, (docs) => { parts.set(k, docs); if (parts.size === keys.length) cb(keys.flatMap((x) => parts.get(x))); }, onErr));
  return () => offs.forEach((f) => f());
}
