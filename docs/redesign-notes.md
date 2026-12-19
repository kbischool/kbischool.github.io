# Redesign notes: KBI Schools public website

`portal/` and the fee portal are untouched, as agreed. Forms, recipients, routes, anchors and the CSP are unchanged.

## Source claims checked against the repo
| Claim | Result |
|---|---|
| "PTA Chairman: To be confirmed" shown | True. Row removed |
| Alumni "to be collected" / "as they are gathered" | True. Removed; page keeps true content and "Share your story" |
| Three staff titles | True. Now "Lead Consultant" everywhere (matches prospectus, brochure, policies). School confirmed |
| No campus photography | True. Layouts work without photos; shot-list in `docs/EDITORIAL-NOTES.md` |
| No `portal.html` though README implied one | True. README fixed; explainer added at `ict.html#which-system` |
| Primary 1-5 vs 1-6 | True conflict. School confirmed **Primary 1-5**; Primary 6 removed from both forms |
| E-learning and KBI Portal both point to `portal/` | True. "E-learning" label removed |
| Hero and quick strip repeat the same links | True. Replaced (see below) |
| News dates hard-coded in two places | True. Now one data file |
| Student speech named a student | Name removed until consent is confirmed |

## What changed
- **Home:** hero keeps one primary and one secondary button; portals are a single "Already with us?" line. The duplicate quick-link strip is now an "I want to…" strip: New parent, Current parent, Student or staff. The decorative code card is now a small, labelled demo (Python, Scratch blocks, micro:bit LED grid with a Run button).
- **News:** `src/data/news.json` is the single source for the home and News pages. Expired notices hide automatically; `npm run check` warns about them. The long speech is a pull-quote card with a "Read the full speech" dialog (plain text without JavaScript).
- **ICT:** "Live online" tag on E-portals, "On campus" on CBT, nothing on E-payments/E-results until confirmed; new "Which system do I use?" explainer (separate sign-ins).
- **Academics:** level tabs (Early years, Nursery, Primary, JSS, SSS) with subject chips and exam badges only where the school's own text states them; the full table is kept in a "Printable subject matrix". Without JavaScript, and in print, all levels show.
- **Mobile:** bottom action bar (KBI Portal, Fees, Apply) at 639 px and below; hides on scroll down and while typing or when the install prompt shows.
- **Checks:** build fails on placeholder strings and old titles, and on images without `alt`; warns on expired notices.
- **Content fixes:** PTA row, alumni wording, staff title.

## Added in the second batch
- Register page: "New family / Current parent" switcher (both forms still show without JavaScript; `#apply` and `#parents` still work).
- Admission: age-to-class finder using only the printed age bands; FAQ "Can I visit the school?" (tours on Open Days); Primary 6 removed from forms.
- WhatsApp (confirmed number) in the mobile action bar, the home CTA band and the FAQ.
- Documents: PDF and Word size chips. Facilities: category filter.

## Still not done (and why)
Interactive pathway timeline with tap-to-open stages, About "2012 to today" timeline (only two dated milestones exist in the school's text, too thin to publish), centralised facts data file, cross-document view transitions, scroll-driven reveals, desktop mega-menu, multi-step progress bar on the application form. These are polish or need more confirmed content; none block launch.

## Tests run
`npm run build`, `npm run check`, eslint and 130 portal tests pass. New scripts smoke-tested in jsdom. **Not run:** Lighthouse, real-browser screenshots, screen-reader pass, offline and update-ready checks.

## Open questions for the school
1. Administrator, Bursar and PTA Chairman names (hidden until confirmed).
2. Which of E-payments and E-results are live?
3. May the graduation speech author be named?
4. Who maintains `src/data/news.json`?
