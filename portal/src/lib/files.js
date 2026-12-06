/** Attachments for notices, lesson notes and assignments.
 *  Firebase Storage needs a paid plan, so each file is kept as one small Firestore document (base64) and the
 *  notice/note/assignment only holds a short list of {id, name, type, size}. Photos are shrunk to fit; other files are capped. */
import { db, auth } from "./firebase.js";
import { effectiveSchoolId } from "./store.js";
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";

export const MAX_BYTES = 700 * 1000;
export const MAX_FILES = 4;
const OK = /\.(pdf|docx?|xlsx?|pptx?|txt|csv|png|jpe?g|gif|webp)$/i;

export const fmtSize = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);
export const safeName = (s) => String(s || "file").replace(/[^\w.\- ()]+/g, "_").slice(0, 80);
/** Returns a plain-words problem with a chosen file, or "" when it can be attached. Photos may be larger: they get shrunk. */
export function checkFile(f) {
  if (!OK.test(f.name || "")) return `${f.name || "That file"} is not a supported type. Use PDF, Word, Excel, PowerPoint, text or a photo.`;
  const photo = /^image\/(png|jpe?g|webp)/.test(f.type || "");
  if (f.size > MAX_BYTES && !photo) return `${f.name} is ${fmtSize(f.size)}. Files must be under ${fmtSize(MAX_BYTES)}. Upload big files to Google Drive and paste the link instead.`;
  if (f.size > 12e6) return `${f.name} is too large.`;
  return "";
}

const read = (blob) => new Promise((ok, no) => { const r = new window.FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
/** Shrinks a photo until it fits the cap. */
async function shrink(file) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
  for (const [side, q] of [[1600, 0.8], [1400, 0.7], [1100, 0.6], [800, 0.55]]) {
    const k = Math.min(1, side / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", q)); if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error("That photo is too detailed to attach. Try a smaller one.");
}

/** Stores one file and returns the short descriptor kept on the notice, note or assignment. */
export async function uploadFile(file, sid) {
  const bad = checkFile(file); if (bad) throw new Error(bad);
  let blob = file, name = safeName(file.name), type = file.type || "application/octet-stream";
  if (file.size > MAX_BYTES) { blob = await shrink(file); type = "image/jpeg"; name = name.replace(/\.\w+$/, "") + ".jpg"; }
  const data = await read(blob);
  const ref = doc(db, `schools/${sid || effectiveSchoolId()}/files/${crypto.randomUUID()}`);
  await setDoc(ref, { name, type, size: blob.size, data, createdBy: auth.currentUser.uid, createdAt: serverTimestamp() });
  return { id: ref.id, name, type, size: blob.size };
}
/** Fetches a stored file and hands it to the browser as a download. */
export async function downloadFile(f, sid) {
  const s = await getDoc(doc(db, `schools/${sid || effectiveSchoolId()}/files/${f.id}`)); if (!s.exists()) throw new Error("This file is no longer available.");
  const blob = await (await fetch(s.data().data)).blob(); const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export const deleteFiles = (list, sid) => Promise.all((list || []).map((f) => deleteDoc(doc(db, `schools/${sid || effectiveSchoolId()}/files/${f.id}`)).catch(() => {})));
