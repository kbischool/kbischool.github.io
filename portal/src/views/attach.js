/** Attach-files control for dialogs, and the download list shown on notices, notes and assignments. */
import { h, mount, toast } from "../lib/dom.js";
import { checkFile, uploadFile, downloadFile, deleteFiles, fmtSize, MAX_FILES, MAX_BYTES } from "../lib/files.js";
import { friendlyAuthError } from "./common.js";

/** Returns { el, commit }. commit() uploads new files, removes dropped ones and resolves to the final list of descriptors. */
export function attachPicker(existing = []) {
  let kept = [...existing]; const added = []; const dropped = [];
  const input = h("input", { type: "file", multiple: true, class: "sr-file", id: "attfile", accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,image/*" });
  const list = h("ul", { class: "attlist plain" }); const msg = h("p", { class: "hint", role: "status" });
  const draw = () => mount(list, [...kept.map((f) => ({ f, old: true })), ...added.map((f) => ({ f, old: false }))].map(({ f, old }) => h("li", {}, h("span", { class: "attname" }, "📎 ", f.name), h("span", { class: "hint" }, ` ${fmtSize(f.size)}`),
    h("button", { type: "button", class: "btn btn-sm btn-danger-quiet", "aria-label": `Remove ${f.name}`, onclick: () => { if (old) { kept = kept.filter((x) => x !== f); dropped.push(f); } else added.splice(added.indexOf(f), 1); draw(); } }, "Remove"))));
  input.onchange = () => { msg.textContent = "";
    for (const f of [...input.files]) { const bad = checkFile(f); if (bad) { msg.textContent = bad; continue; } if (kept.length + added.length >= MAX_FILES) { msg.textContent = `You can attach up to ${MAX_FILES} files.`; break; } added.push(f); }
    input.value = ""; draw(); };
  draw();
  const el = h("div", { class: "field attach" }, h("span", { class: "lbl" }, "Attach files (optional)"), h("label", { class: "btn btn-sm", for: "attfile" }, "Choose files"), input, list, msg, h("p", { class: "hint" }, `PDF, Word, Excel, PowerPoint or photos, up to ${fmtSize(MAX_BYTES)} each (photos are shrunk automatically).`));
  return { el, async commit() { const out = [...kept]; for (const f of added) out.push(await uploadFile(f)); return out; },
    /** Call after the item is saved: removes the files the person took off. */ cleanup: () => deleteFiles(dropped) };
}

/** Download buttons for an item's attachments. */
export function fileList(files, sid) {
  if (!files?.length) return null;
  return h("div", { class: "attlist" }, files.map((f) => h("button", { type: "button", class: "btn btn-sm attbtn", onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await downloadFile(f, sid); } catch (err) { toast(friendlyAuthError(err), "error"); } b.disabled = false; } }, "📎 ", f.name, h("span", { class: "hint" }, ` ${fmtSize(f.size)}`))));
}
