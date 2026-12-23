/*
 * Post-build checks on dist/. Fails (exit 1) only for problems that would ship a broken site:
 * missing files, broken internal links or anchors, invalid manifest, bad service worker precache list.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const problems = [];
const warn = [];
const bad = (m) => problems.push(m);
const base = JSON.parse(readFileSync(join(dist, 'site.webmanifest'), 'utf8')).scope;
const stripBase = (p) => (p.startsWith(base) ? p.slice(base.length) : null);
const htmlFiles = readdirSync(dist).filter((f) => f.endsWith('.html'));
if (existsSync(join(dist, 'documents'))) for (const f of readdirSync(join(dist, 'documents'))) if (f.endsWith('.html')) htmlFiles.push('documents/' + f);

const idsByFile = {};
for (const f of htmlFiles) {
  const html = readFileSync(join(dist, f), 'utf8');
  idsByFile[f] = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
}

for (const f of htmlFiles) {
  const html = readFileSync(join(dist, f), 'utf8');
  if (/\{\{[^}]+\}\}/.test(html)) bad(`${f}: unresolved template token ${html.match(/\{\{[^}]+\}\}/)[0]}`);
  if (!/<title>[^<]{5,}<\/title>/.test(html)) bad(`${f}: missing title`);
  const idList = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dupe = idList.find((x, i) => idList.indexOf(x) !== i);
  if (dupe) bad(`${f}: duplicate id "${dupe}"`);
  if (!/<meta name="description" content="[^"]{40,}/.test(html)) warn.push(`${f}: short or missing meta description`);
  if ((html.match(/<h1[ >]/g) || []).length !== 1) bad(`${f}: expected exactly one h1`);
  if (/\sstyle="/.test(html)) bad(`${f}: inline style attribute (blocked by the Content Security Policy)`);
  if (/\son[a-z]+="/.test(html)) bad(`${f}: inline event handler`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\salt=/.test(m[0])) bad(`${f}: image without alt: ${m[0].slice(0, 80)}`);
    if (!/\swidth=/.test(m[0]) || !/\sheight=/.test(m[0])) bad(`${f}: image without width/height: ${m[0].slice(0, 80)}`);
  }
  for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) if (!/rel="[^"]*noopener/.test(m[0])) bad(`${f}: target=_blank without noopener`);
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|data:|#)/.test(u)) continue;
    const [pathPart, hash] = u.split('#');
    const [pathNoQuery] = pathPart.split('?');
    const rel = stripBase(pathNoQuery);
    if (rel === null) { bad(`${f}: link outside base path: ${u}`); continue; }
    const target = rel === '' ? 'index.html' : rel;
    if (!existsSync(join(dist, target))) { bad(`${f}: broken link or asset ${u}`); continue; }
    if (hash && target.endsWith('.html') && !idsByFile[target].has(hash)) bad(`${f}: anchor #${hash} not found in ${target}`);
  }
  for (const m of html.matchAll(/href="#([^"]+)"/g)) if (!idsByFile[f].has(m[1])) bad(`${f}: in-page anchor #${m[1]} not found`);
}
for (const m of readFileSync(join(dist, 'assets/css/site.css'), 'utf8').matchAll(/url\(([^)]+)\)/g)) {
  const u = m[1].replace(/['"]/g, '');
  if (u.startsWith('data:') || u.startsWith('http')) continue;
  if (!existsSync(join(dist, 'assets/css', u))) bad(`site.css: missing ${u}`);
}

/* manifest */
const mf = JSON.parse(readFileSync(join(dist, 'site.webmanifest'), 'utf8'));
for (const k of ['name', 'short_name', 'id', 'start_url', 'scope', 'display', 'icons', 'theme_color', 'background_color']) if (!mf[k]) bad(`manifest: missing ${k}`);
if (!mf.start_url.startsWith(mf.scope)) bad('manifest: start_url is outside scope');
const iconSizes = new Set();
for (const i of mf.icons || []) {
  const rel = stripBase(i.src);
  if (rel === null || !existsSync(join(dist, rel))) bad(`manifest: icon missing ${i.src}`);
  iconSizes.add(i.sizes + ':' + i.purpose);
}
if (!iconSizes.has('192x192:any') || !iconSizes.has('512x512:any') || !iconSizes.has('512x512:maskable')) bad('manifest: needs 192, 512 and maskable 512 icons');
for (const s of mf.shortcuts || []) if (!existsSync(join(dist, stripBase(s.url.split('#')[0]) || 'index.html'))) bad(`manifest: shortcut target missing ${s.url}`);

/* service worker */
const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
const list = JSON.parse(sw.match(/const URLS = (\[[\s\S]*?\]);/)[1]);
for (const u of list) {
  const rel = stripBase(u.split('?')[0]); 
  if (rel === null) { bad(`sw: precache outside base: ${u}`); continue; }
  if (rel !== '' && !existsSync(join(dist, rel))) bad(`sw: precache file missing ${u}`);
}
if (!list.includes(base + 'offline.html')) bad('sw: offline.html is not precached');
if (!existsSync(join(dist, '404.html'))) bad('404.html missing');

/* documents: nothing sensitive and nothing oversized may ship */
const docFiles = join(dist, 'documents', 'files');
if (existsSync(docFiles)) {
  for (const f of readdirSync(docFiles)) {
    if (!/\.(pdf|docx)$/.test(f)) bad(`documents/files/${f}: only PDF and Word files may be published`);
    if (statSync(join(docFiles, f)).size > 5 * 1024 * 1024) bad(`documents/files/${f}: larger than 5 MB`);
  }
  const forbidden = /(account number|account name|0123987925|wema bank|moniepoint|payslip|debtors? register|\bpaye\b|marking guide)/i;
  for (const f of htmlFiles.filter((x) => x.startsWith('documents/'))) {
    const m = readFileSync(join(dist, f), 'utf8').match(forbidden);
    if (m) bad(`${f}: contains "${m[0]}", which must not be published`);
  }
}


// Internal placeholders and conflicting staff titles must never reach parents.
for (const f of htmlFiles) {
  const t = readFileSync(join(dist, f), 'utf8');
  const m = t.match(/(to be confirmed|to be collected|as they are gathered|Consultant \/ Manager|School Consultant|Primary 6)/i);
  if (m) bad(`${f}: contains "${m[0]}" (internal placeholder or conflicting title)`);
}

// Every image needs an alt attribute (empty is fine for decoration).
for (const f of htmlFiles) {
  const t = readFileSync(join(dist, f), 'utf8');
  for (const m of t.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) bad(`${f}: <img> without alt: ${m[0].slice(0, 80)}`);
}

// The school's phone, WhatsApp and email come from src/data/facts.json; any other number or address in a link means a page bypassed it.
{
  const facts = JSON.parse(readFileSync(join(dist, '..', 'src/data/facts.json'), 'utf8'));
  for (const f of htmlFiles) {
    const html = readFileSync(join(dist, f), 'utf8');
    for (const m of html.matchAll(/href="tel:([^"]+)"/g)) if (m[1] !== facts.phone) problems.push(`${f}: phone link ${m[1]} is not the number in facts.json`);
    for (const m of html.matchAll(/https:\/\/wa\.me\/(\d+)/g)) if (m[1] !== facts.whatsapp) problems.push(`${f}: WhatsApp link ${m[1]} is not the number in facts.json`);
    for (const m of html.matchAll(/mailto:([^"?]+)/g)) if (m[1] !== facts.email) problems.push(`${f}: email link ${m[1]} is not the address in facts.json`);
  }
}

// Announcements past their "expires" date are hidden by the build; remind the editor to tidy news.json.
{
  const nf = join(dist, '..', 'src/data/news.json');
  if (existsSync(nf)) {
    const today = new Date().toISOString().slice(0, 10);
    for (const a of JSON.parse(readFileSync(nf, 'utf8')).announcements) if (a.expires && a.expires < today) warn.push(`news.json: "${a.title}" expired on ${a.expires} and is hidden; remove or update it`);
  }
}

for (const w of warn) console.warn('warning: ' + w);
if (problems.length) { console.error('\nCHECK FAILED:\n- ' + problems.join('\n- ') + '\n'); process.exit(1); }
console.log(`Checks passed: ${htmlFiles.length} pages (${htmlFiles.filter((x) => x.startsWith('documents/')).length - 0} in documents/), manifest, service worker precache of ${list.length} files.`);
