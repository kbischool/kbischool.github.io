# Redesign notes: KBI Schools public website

`portal/` and the fee portal are untouched, as agreed. Forms, recipients, routes, anchors and the CSP are unchanged.

## Source claims checked against the repo
| Claim | Result |
|---|---|
| "PTA Chairman: To be confirmed" shown | True. Row removed |
| Alumni "to be collected" / "as they are gathered" | True. Removed; page keeps true content and "Share your story" |
| Three staff titles | True. Now "Lead Consultant" everywhere (matches prospectus, brochure, policies). **School to confirm** |
| No campus photography | True. Layouts work without photos; shot-list in `docs/EDITORIAL-NOTES.md` |
| No `portal.html` though README implied one | True. README fixed; explainer added at `ict.html#which-system` |
| Primary 1-5 vs 1-6 | True conflict. **Not changed.** Site text says 1-5, forms offer Primary 6 |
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

## Not done
Cross-document view transitions, scroll-driven reveals, count-up stats, sticky condensing header, desktop mega-menu, interactive pathway timeline, Facilities filter/gallery slot, Documents file-type icons/size chips, Register two-mode switcher and multi-step form, Age-to-class finder, About timeline and values explorer, centralised facts file, mobile bottom bar WhatsApp. Each needs visual testing in a real browser; none depend on unconfirmed facts being invented.

## Tests run
`npm run build`, `npm run check`, eslint, and the 130 portal tests pass. New scripts were smoke-tested in jsdom (tabs, demo, dialog, news cards). **Not run:** Lighthouse, real-browser screenshots, screen-reader pass, offline/update behaviour. Please check home, academics, news and ict at 360 px, in light and dark, before merging.

## Open questions for the school
1. Primary 1-5 or 1-6, and the correct age bands?
2. Babatunde Awoyemi's public title; Administrator, Bursar, PTA Chairman names.
3. Which of E-payments and E-results are live?
4. Is +234 812 690 9498 the admissions line? Are tours offered ("Book a visit")?
5. May the graduation speech author be named?
6. Who maintains `src/data/news.json`?
