/*
 * KBI Schools site builder. Zero dependencies apart from the two font packages.
 * Reads src/, writes dist/. Runs inside GitHub Actions; nobody needs to run it locally.
 *
 * Environment (set automatically by the deploy workflow):
 *   SITE_ORIGIN  e.g. https://kbischool.github.io          (default shown)
 *   BASE_PATH    "" for a user site or custom domain, "/repo-name" for a project site
 */
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const out = join(root, 'dist');

const origin = (process.env.SITE_ORIGIN || 'https://kbischool.github.io').replace(/\/+$/, '');
let base = (process.env.BASE_PATH || '').trim();
base = '/' + base.replace(/^\/+|\/+$/g, '');
base = base === '/' ? '/' : base + '/';
const homeUrl = origin + base;

const fail = (msg) => { console.error('\nBUILD FAILED: ' + msg + '\n'); process.exit(1); };
const read = (p) => readFileSync(p, 'utf8');
const write = (p, data) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, data); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/* ---- Fonts (self-hosted from the Fontsource packages) ------------------- */
const fontFiles = [
  ['@fontsource-variable/sora', 'sora-latin-wght-normal.woff2'],
  ['@fontsource-variable/inter', 'inter-latin-wght-normal.woff2']
];
for (const [pkg, file] of fontFiles) {
  const from = join(root, 'node_modules', pkg, 'files', file);
  if (!existsSync(from)) fail(`Font file missing: ${pkg}/files/${file}. The workflow step "Install dependencies" must run before the build.`);
  mkdirSync(join(out, 'assets/fonts'), { recursive: true });
  cpSync(from, join(out, 'assets/fonts', file));
}
const fontCss = `@font-face{font-family:"Sora Variable";font-style:normal;font-display:swap;font-weight:100 800;src:url(../fonts/sora-latin-wght-normal.woff2) format("woff2-variations"),url(../fonts/sora-latin-wght-normal.woff2) format("woff2")}
@font-face{font-family:"Inter Variable";font-style:normal;font-display:swap;font-weight:100 900;src:url(../fonts/inter-latin-wght-normal.woff2) format("woff2-variations"),url(../fonts/inter-latin-wght-normal.woff2) format("woff2")}
`;

/* ---- CSS: tokens + components, lightly minified ------------------------- */
const css = (fontCss + read(join(src, 'assets/css/tokens.css')) + read(join(src, 'assets/css/main.css')))
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s+/g, ' ')
  .replace(/\s*([{};,])\s*/g, '$1')
  .replace(/;}/g, '}')
  .trim();
write(join(out, 'assets/css/site.css'), css);

/* ---- JS and images ------------------------------------------------------ */
cpSync(join(src, 'assets/js'), join(out, 'assets/js'), { recursive: true });
cpSync(join(src, 'assets/img'), join(out, 'assets/img'), { recursive: true });
if (existsSync(join(src, 'public'))) cpSync(join(src, 'public'), out, { recursive: true });

/* ---- Content hash used for cache busting and the service worker version - */
const hash = createHash('sha1');
const hashTree = (dir) => {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) hashTree(p); else { hash.update(relative(src, p)); hash.update(readFileSync(p)); }
  }
};
hashTree(src);
hash.update(base + origin);
const version = hash.digest('hex').slice(0, 10);

/* ---- Pages --------------------------------------------------------------- */
const layout = read(join(src, 'layout.html'));
const pagesDir = join(src, 'pages');
const pages = readdirSync(pagesDir).filter((f) => f.endsWith('.html')).map((f) => {
  const raw = read(join(pagesDir, f));
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) fail(`${f}: missing front matter block`);
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { file: f.replace(/\.html$/, ''), meta, body: m[2].trim() };
});
if (!pages.length) fail('No pages found in src/pages');

/* ---- Documents library (src/documents, written by tools/documents/convert.py) ------------- */
const docsDir = join(src, 'documents');
const fmtSize = (bytes) => (bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB');
const fileSize = (name) => fmtSize(statSync(join(docsDir, 'files', name)).size);
let docsCatalog = null;
if (existsSync(join(docsDir, 'catalog.json'))) {
  docsCatalog = JSON.parse(read(join(docsDir, 'catalog.json')));
  const ids = new Set();
  for (const d of docsCatalog.documents) {
    if (ids.has(d.id)) fail(`documents/catalog.json: duplicate id ${d.id}`);
    ids.add(d.id);
    if (!existsSync(join(docsDir, 'content', `${d.id}.html`))) fail(`documents: missing content/${d.id}.html`);
    for (const k of ['pdf', 'docx']) if (d[k] && !existsSync(join(docsDir, 'files', d[k]))) fail(`documents: missing files/${d[k]}`);
  }
  const docActions = (d, withRead) => {
    const links = [];
    if (withRead) links.push(`<a class="btn btn-secondary btn-sm" href="{{base}}documents/${d.id}.html">Read<span class="sr-only"> ${esc(d.title)} online</span></a>`);
    if (d.pdf) links.push(`<a class="btn ${withRead ? 'btn-ghost' : 'btn-primary'} btn-sm" href="{{base}}documents/files/${d.pdf}" download><svg class="icon" aria-hidden="true"><use href="#i-download"/></svg>PDF <span class="doc-size">${fileSize(d.pdf)}</span><span class="sr-only"> of ${esc(d.title)}</span></a>`);
    if (d.docx) links.push(`<a class="btn ${withRead ? 'btn-ghost' : 'btn-secondary'} btn-sm" href="{{base}}documents/files/${d.docx}" download><svg class="icon" aria-hidden="true"><use href="#i-download"/></svg>Word <span class="doc-size">${fileSize(d.docx)}</span><span class="sr-only"> copy of ${esc(d.title)}</span></a>`);
    return links.join('');
  };
  const library = docsCatalog.categories.map((c) => {
    const items = docsCatalog.documents.filter((d) => d.cat === c.id);
    if (!items.length) return '';
    return `<section class="doc-group" id="${c.id}" data-doc-group>
      <div class="section-head"><h2>${esc(c.title)}</h2><p class="lede">${esc(c.intro)}</p></div>
      <ul class="doc-list">${items.map((d) => `
        <li class="doc-item" data-doc-item data-search="${esc((d.title + ' ' + d.desc + ' ' + d.who).toLowerCase())}">
          <div class="doc-item-main">
            <h3><a href="{{base}}documents/${d.id}.html">${esc(d.title)}</a></h3>
            <p>${esc(d.desc)}</p>
            <p class="doc-meta"><span class="badge badge--muted">${esc(d.who)}</span>${d.docx ? '<span class="badge">Form</span>' : ''}${d.pdf ? `<span class="badge badge--muted">PDF &middot; ${fileSize(d.pdf)}</span>` : ''}${d.docx ? `<span class="badge badge--muted">Word &middot; ${fileSize(d.docx)}</span>` : ''}</p>
          </div>
          <div class="doc-item-actions">${docActions(d, true)}</div>
        </li>`).join('')}
      </ul>
    </section>`;
  }).join('\n');
  const libPage = pages.find((p) => p.file === 'documents');
  if (libPage) libPage.body = libPage.body.replace('{{documents_library}}', library);

  for (const d of docsCatalog.documents) {
    const content = read(join(docsDir, 'content', `${d.id}.html`));
    const cat = docsCatalog.categories.find((c) => c.id === d.cat);
    const isForm = Boolean(d.docx);
    const intro = isForm
      ? 'This is a form. Download it to print and complete by hand, or open the Word copy and type before you print. Return it to the school office.'
      : d.kind === 'fees'
        ? 'Fees can be reviewed by management each term. Please confirm with the school office before you pay.'
        : 'You can read this document on this page, download it as a PDF, or print it.';
    pages.push({
      file: `documents/${d.id}`,
      meta: {
        title: `${esc(d.title)} · KBI Schools`,
        description: esc(`${d.desc} Read it online or download it from the KBI Schools documents library.`),
        nav: 'documents', hero: 'page', crumb: esc(d.title), h1: esc(d.title), lede: esc(d.desc),
        parent: 'Documents|documents.html'
      },
      body: `<section class="section section--tight">
  <div class="container container--doc">
    <div class="doc-actions" role="group" aria-label="Ways to use this document">
      ${docActions(d, false)}
      <button class="btn btn-secondary btn-sm" type="button" data-print hidden>Print this page</button>
    </div>
    <p class="small muted doc-intro">${esc(intro)}</p>
    <article class="doc" aria-label="${esc(d.title)}">
${content}
    </article>
    <div class="doc-foot">
      <p class="small muted">${esc(cat.title)} · ${esc(docsCatalog.updated)}. Documents can change between sessions. If you are unsure you have the latest version, ask the school office on <a href="tel:+2348126909498">+234 812 690 9498</a>.</p>
      <a class="btn btn-secondary btn-sm" href="{{base}}documents.html#${d.cat}">Back to all ${esc(cat.title.toLowerCase())}</a>
    </div>
  </div>
</section>`
    });
  }
  if (existsSync(join(docsDir, 'files'))) cpSync(join(docsDir, 'files'), join(out, 'documents/files'), { recursive: true });
}


/* ---- School calendar (src/calendar/calendar.json, edited once a session) -------------------- */
const calFile = join(src, 'calendar', 'calendar.json');
if (existsSync(calFile)) {
  const cal = JSON.parse(read(calFile));
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const parse = (iso, where) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) fail(`calendar.json: ${where} must be YYYY-MM-DD, got "${iso}"`);
    const d = new Date(iso + 'T00:00:00Z');
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) fail(`calendar.json: ${where} is not a real date: ${iso}`);
    return d;
  };
  const day = (d) => `${DAYS[d.getUTCDay()]} ${ord(d.getUTCDate())}`;
  const full = (d) => `${day(d)} ${MONTHS[d.getUTCMonth()]}, ${d.getUTCFullYear()}`;
  const fmtFrom = (r, a, b) => (r.pair && b ? `${day(a)} &amp; ${day(b)} ${MONTHS[b.getUTCMonth()]}, ${b.getUTCFullYear()}` : full(a));
  const short = (d) => `${DAYS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
  const KINDS = { term: 'term', open: 'open', break: 'break', vacation: 'vacation' };
  let prevEnd = null;
  const terms = cal.terms.map((t, ti) => ({
    name: t.name, n: ti + 1,
    rows: t.rows.map((r, ri) => {
      const where = `${t.name} row ${ri + 1}`;
      if (!KINDS[r.kind]) fail(`calendar.json: ${where} has unknown kind "${r.kind}"`);
      const a = parse(r.from, `${where} "from"`); const b = r.to ? parse(r.to, `${where} "to"`) : null;
      if (b && b < a) fail(`calendar.json: ${where} ends before it starts`);
      return { ...r, a, b };
    })
  }));
  for (const t of terms) { const first = t.rows[0]; if (prevEnd && first.a <= prevEnd) fail(`calendar.json: ${t.name} starts before the previous term ends`); prevEnd = (t.rows[t.rows.length - 1].b || t.rows[t.rows.length - 1].a); }
  const nextDay = parse(cal.next.date, '"next" date');
  const tableFor = (t) => `<article class="card cal-term cal-term--${t.n}" aria-labelledby="cal-t${t.n}">
      <h3 id="cal-t${t.n}" class="cal-term-name">${esc(t.name)}</h3>
      <div class="table-wrap mt-4"><table class="table cal-table">
        <thead><tr><th scope="col">Event</th><th scope="col">From</th><th scope="col">To</th><th scope="col" class="num">Duration</th></tr></thead>
        <tbody>${t.rows.map((r) => `
          <tr><td data-label="Event">${esc(r.label)}</td><td data-label="From">${fmtFrom(r, r.a, r.b)}</td><td data-label="To">${r.b && !r.pair ? full(r.b) : '&ndash;'}</td><td class="num" data-label="Duration">${esc(r.duration)}</td></tr>`).join('')}
        </tbody></table></div>
    </article>`;
  /* the timeline is drawn in the browser from this list; the tables are the no-JavaScript fallback */
  const titleOf = (t, r) => (r.kind === 'term' ? r.label : r.kind === 'vacation' ? `Vacation after ${t.name}` : `${t.name} ${r.label}`);
  const events = terms.flatMap((t) => t.rows.map((r) => ({ id: `${t.n}-${r.kind}`, title: titleOf(t, r), kind: r.kind, start: r.from, end: r.to || '', note: r.duration || '' })));
  events.push({ id: 'next-session', title: cal.next.label, kind: 'term', start: cal.next.date, end: '', note: '' });
  const calData = `<script type="application/json" id="cal-data">${JSON.stringify({ session: cal.session, events }).replace(/</g, '\\u003c')}</script>`;
  const projectId = (process.env.VITE_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || '').trim();
  const calFeed = projectId ? `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/publicSchools?pageSize=10` : '';
  const calTerms = `<noscript><div class="cal-grid">${terms.map(tableFor).join('\n')}</div></noscript>`;
  const calFixtures = `<ul class="checklist mt-4">${(cal.fixtures || []).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`;
  const calNotes = `<ul class="cal-notes">${cal.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`;
  /* fallback for the home page strip: the three term spans (the browser swaps in what is on now and next) */
  const homeTerms = terms.map((t) => { const r = t.rows[0]; return `<li class="cal-glance-item"><span class="badge cal-badge cal-badge--${t.n}">${esc(t.name)}</span><strong>${short(r.a)} &ndash; ${short(r.b)}</strong><span class="small muted">${esc(r.duration)}</span></li>`; }).join('');
  const subs = {
    calendar_session: esc(cal.session), calendar_source: esc(cal.source), calendar_terms: calTerms, calendar_data: calData, calendar_feed: esc(calFeed), calendar_notes: calNotes, calendar_fixtures: calFixtures,
    calendar_home: `<ul class="cal-glance">${homeTerms}</ul>`
  };
  for (const p of pages) p.body = p.body.replace(/\{\{(calendar_\w+)\}\}/g, (all, k) => (k in subs ? subs[k] : all));
  for (const p of pages) for (const k of ['title', 'description', 'h1', 'lede', 'crumb']) if (p.meta[k]) p.meta[k] = p.meta[k].replace(/\{\{(calendar_\w+)\}\}/g, (all, kk) => (kk in subs ? subs[kk] : all));
}


/* ---- News and announcements (src/data/news.json is the single source) ---------------------- */
const newsFile = join(src, 'data', 'news.json');
if (existsSync(newsFile)) {
  const news = JSON.parse(read(newsFile));
  const todayIso = new Date().toISOString().slice(0, 10);
  const live = news.announcements.filter((a) => !a.expires || a.expires >= todayIso);
  for (const a of news.announcements) {
    if (!a.id || !a.title || !a.badge || !a.body) fail(`news.json: every announcement needs id, badge, title and body (${a.id || a.title || 'unnamed'})`);
    if (a.expires && !/^\d{4}-\d{2}-\d{2}$/.test(a.expires)) fail(`news.json: ${a.id} "expires" must be YYYY-MM-DD`);
  }
  const meta = (badge, date, muted) => `<div class="news-meta"><span class="badge${muted ? ' badge--muted' : ''}">${esc(badge)}</span>${date ? `<span class="date-chip">${esc(date)}</span>` : ''}</div>`;
  const homeCards = live.filter((a) => (a.where || []).includes('home')).slice(0, 2).map((a) =>
    `<article class="card news-card reveal"${a.expires ? ` data-expires="${a.expires}"` : ''}>${meta(a.badge, a.date)}<h3>${esc(a.title)}</h3><p>${esc(a.summary || a.body)}</p><div class="row"><a class="btn btn-ghost" href="{{base}}news.html#announcements">Read more</a></div></article>`);
  if (news.annual) homeCards.push(`<article class="card news-card reveal">${meta(news.annual.badge, news.annual.date, true)}<h3>${esc(news.annual.title)}</h3><p>${esc(news.annual.summary)}</p><div class="row"><a class="btn btn-ghost" href="{{base}}${news.annual.cta.href}">${esc(news.annual.cta.label)}</a></div></article>`);
  const newsCards = live.filter((a) => (a.where || []).includes('news')).map((a) =>
    `<article class="card news-card reveal"${a.expires ? ` data-expires="${a.expires}"` : ''}>${meta(a.badge, a.date)}<h3>${esc(a.title)}</h3><p>${esc(a.body)}</p>${a.cta ? `<div class="row"><a class="btn btn-secondary btn-sm" href="{{base}}${a.cta.href}">${esc(a.cta.label)}</a></div>` : ''}</article>`);
  const nsubs = {
    news_home: homeCards.join('\n      '),
    news_announcements: newsCards.length ? newsCards.join('\n      ') : '<p class="muted" data-news-empty>There are no current announcements. Please check back soon or ask the school office.</p>'
  };
  for (const p of pages) p.body = p.body.replace(/\{\{(news_\w+)\}\}/g, (all, k) => (k in nsubs ? nsubs[k] : all));
}

/* ---- School history timeline (src/data/history.json: confirmed milestones only) ------------ */
const histFile = join(src, 'data', 'history.json');
if (existsSync(histFile)) {
  const hist = JSON.parse(read(histFile));
  for (const m of hist.milestones) if (!m.year || !m.title) fail('history.json: every milestone needs a year and a title');
  const tl = `<ol class="timeline">${hist.milestones.map((m) => `<li class="timeline-item"><span class="timeline-year">${esc(m.year)}</span><div><h3>${esc(m.title)}</h3>${m.text ? `<p>${esc(m.text)}</p>` : ''}</div></li>`).join('')}</ol>`;
  for (const p of pages) p.body = p.body.replace('{{history_timeline}}', tl);
}

const facts = JSON.parse(readFileSync(join(root, 'src/data/facts.json'), 'utf8'));
for (const k of ['phone', 'phoneDisplay', 'whatsapp', 'email', 'street', 'address', 'addressShort', 'founded']) if (!facts[k] || typeof facts[k] !== 'string') fail(`facts.json: "${k}" is missing`);
if (!/^\+\d{10,15}$/.test(facts.phone) || !/^\d{10,15}$/.test(facts.whatsapp) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(facts.email)) fail('facts.json: phone, whatsapp or email is not in a valid format');
const factTokens = {
  fact_phone: facts.phone, fact_phone_display: facts.phoneDisplay, fact_whatsapp: facts.whatsapp, fact_email: facts.email,
  fact_street: esc(facts.street), fact_address: esc(facts.address), fact_address_short: esc(facts.addressShort), fact_founded: facts.founded
};

const sameAs = [
  'https://www.facebook.com/kbischoolsibadan/',
  'https://x.com/kbi_schools',
  'https://www.instagram.com/kbi_schools/',
  'https://www.linkedin.com/company/knowledge-base-international-schools/'
];
const schoolLd = {
  '@context': 'https://schema.org',
  '@type': 'School',
  name: 'Knowledge Base International Schools',
  alternateName: 'KBI Schools',
  url: homeUrl,
  logo: origin + base + 'assets/img/logo.png',
  image: origin + base + 'assets/img/og-image.png',
  foundingDate: facts.founded,
  slogan: 'Knowledge in Humility',
  email: facts.email,
  telephone: facts.phone,
  address: {
    '@type': 'PostalAddress',
    streetAddress: facts.street,
    addressLocality: 'Moniya, Ibadan',
    addressRegion: 'Oyo State',
    addressCountry: 'NG'
  },
  sameAs
};
const ldTag = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;

const tokens = (s, extra = {}) => s
  .replace(/\{\{base\}\}/g, base)
  .replace(/\{\{site\}\}/g, origin)
  .replace(/\{\{year\}\}/g, String(new Date().getFullYear()))
  .replace(/\{\{v\}\}/g, version)
  .replace(/\{\{(\w+)\}\}/g, (all, k) => (k in extra ? extra[k] : k in factTokens ? factTokens[k] : all));

const sitemapEntries = [];
for (const p of pages) {
  const { meta } = p;
  const isHome = p.file === 'index';
  const url = isHome ? homeUrl : `${homeUrl}${p.file}.html`;
  const noindex = meta.noindex === 'true';
  let content = tokens(p.body);

  if (meta.hero === 'page') {
    const [parentName, parentHref] = meta.parent ? meta.parent.split('|').map((x) => x.trim()) : [];
    const crumb = `<ol class="breadcrumb" aria-label="Breadcrumb"><li><a href="${base}">Home</a></li>${parentName ? `<li><a href="${base}${parentHref}">${parentName}</a></li>` : ''}<li aria-current="page">${meta.crumb || meta.h1}</li></ol>`;
    const sub = meta.subnav
      ? `<nav class="subnav" aria-label="On this page">${meta.subnav.split(';').map((s) => { const [id, label] = s.split('|').map((x) => x.trim()); return `<a href="#${id}">${label}</a>`; }).join('')}</nav>`
      : '';
    content = `<section class="page-hero"><div class="container">${crumb}<h1>${meta.h1}</h1><p class="lede">${meta.lede}</p>${sub}</div></section>\n` + content;
  }

  const lds = [];
  if (isHome || p.file === 'contact') lds.push(ldTag(schoolLd));
  if (!isHome && meta.hero === 'page') {
    lds.push(ldTag({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: homeUrl },
        ...(meta.parent ? [{ '@type': 'ListItem', position: 2, name: meta.parent.split('|')[0].trim(), item: homeUrl + meta.parent.split('|')[1].trim() }] : []),
        { '@type': 'ListItem', position: meta.parent ? 3 : 2, name: (meta.crumb || meta.h1).replace(/&amp;/g, '&'), item: url }
      ]
    }));
  }

  const current = (k) => (meta.nav === k ? ' aria-current="page"' : '');
  let html = layout
    .replace(/\{\{current:(\w+)\}\}/g, (a, k) => current(k))
    .replace(/\{\{groupany:([\w,]+)\}\}/g, (a, ks) => (ks.split(',').includes(meta.nav) ? ' is-current' : ''))
    .replace(/\{\{group:(\w+)\}\}/g, (a, k) => (meta.nav === k ? ' is-current' : ''));
  html = tokens(html, {
    title: esc(meta.title), description: esc(meta.description), canonical: url,
    robots: noindex ? '<meta name="robots" content="noindex">' : '',
    jsonld: lds.join('\n'), content
  });
  html = html.replace(/\{\{content\}\}/g, () => content); // content may itself contain tokens already resolved
  write(join(out, `${p.file}.html`), html);
  if (!noindex && p.file !== '404') sitemapEntries.push(url);
}

/* ---- sitemap, robots ------------------------------------------------------ */
const today = new Date().toISOString().slice(0, 10);
write(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.map((u) => `<url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}${base}sitemap.xml\n`);

/* ---- Web app manifest ------------------------------------------------------ */
const shots = [];
for (const [file, sizes, form] of [['screenshot-wide.png', '1280x720', 'wide'], ['screenshot-narrow.png', '720x1280', 'narrow']]) {
  if (existsSync(join(src, 'assets/img', file))) shots.push({ src: `${base}assets/img/${file}`, sizes, type: 'image/png', form_factor: form, label: 'KBI Schools home page' });
}
const manifest = {
  id: base,
  name: 'Knowledge Base International Schools',
  short_name: 'KBI Schools',
  description: 'Crèche to Senior Secondary education in Moniya, Ibadan, with STEM, Coding and Robotics. Admissions, news, results and contacts.',
  start_url: base,
  scope: base,
  display: 'standalone',
  orientation: 'any',
  background_color: '#f6fbfd',
  theme_color: '#f6fbfd',
  lang: 'en-NG',
  dir: 'ltr',
  categories: ['education'],
  icons: [
    { src: `${base}assets/img/favicon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: `${base}assets/img/favicon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: `${base}assets/img/maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ],
  shortcuts: [
    { name: 'Apply for admission', short_name: 'Apply', url: `${base}register.html#apply`, icons: [{ src: `${base}assets/img/favicon-192.png`, sizes: '192x192', type: 'image/png' }] },
    { name: 'News and events', short_name: 'News', url: `${base}news.html`, icons: [{ src: `${base}assets/img/favicon-192.png`, sizes: '192x192', type: 'image/png' }] },
    { name: 'KBI Portal', short_name: 'Portal', url: `${base}portal/`, icons: [{ src: `${base}assets/img/favicon-192.png`, sizes: '192x192', type: 'image/png' }] },
    { name: 'Contact the school', short_name: 'Contact', url: `${base}contact.html`, icons: [{ src: `${base}assets/img/favicon-192.png`, sizes: '192x192', type: 'image/png' }] }
  ]
};
if (shots.length) manifest.screenshots = shots;
write(join(out, 'site.webmanifest'), JSON.stringify(manifest, null, 2));

/* ---- Service worker ---------------------------------------------------------- */
const precache = new Set([base]);
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    const rel = relative(out, p).split('\\').join('/');
    if (rel.startsWith('documents/') || rel === 'sw.js' || rel === 'robots.txt' || rel === 'sitemap.xml' || rel === '404.html' || /screenshot-/.test(rel) || /og-image|logo-square|logo\.png|favicon-(16|48|180|192|512)|maskable/.test(rel)) continue;
    precache.add(base + rel + (/^assets\/(css|js)\//.test(rel) ? `?v=${version}` : ''));
  }
};
walk(out);
write(join(out, 'sw.js'), read(join(src, 'sw.template.js'))
  .replace('__VERSION__', version).replace('__BASE__', base)
  .replace('__PRECACHE__', JSON.stringify([...precache].sort(), null, 2)));

console.log(`Built ${pages.length} pages (${docsCatalog ? docsCatalog.documents.length : 0} documents), ${precache.size} precached files. base=${base} origin=${origin} version=${version}`);
