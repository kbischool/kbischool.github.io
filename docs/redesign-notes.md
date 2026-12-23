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
| Student speech named a student | Consent confirmed by the school; name restored |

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

## Added in the third batch
- **Pathway:** tap a stage to open it. Horizontal on desktop, vertical on phones; all stages show without JavaScript. Exam badges come only from the school's own text.
- **About timeline:** built from `src/data/history.json`, which holds only confirmed milestones (2012 founding, 2023/2024 STEM school-wide, 2026/2027 admissions open). It is short on purpose. To add more, edit that one file with the year, title and text the school confirms.

## Added in the fourth batch
- **One facts file:** `src/data/facts.json` holds the phone, WhatsApp, email, address and founding year. Pages, footer, forms, the form fallback and the search-engine data all read it; `npm run check` fails if any link uses a different number or email.
- **Desktop menu:** each link in the About, Admission, Academics and More menus now has a one-line description (hidden on phones, where the menu stays compact). More shows in two columns.
- **Scroll reveal:** browsers that support scroll-driven animation use it; others keep the earlier observer-based reveal. Reduced-motion and print show everything at once.
- **Application form:** three steps (Child, Parent or guardian, Review and send) with a progress bar and a summary before sending. Same fields, same checks and the same delivery; without JavaScript the whole form shows at once.

## Added in the fifth batch
- **Parents & students:** a desktop menu group ("Parents" in the bar, "Parents & students" on phones and wide screens) with the KBI Portal, Fees & Accounts and a "Which one do I use?" page (`parents.html`) that explains each in one line and says they are separate sign-ins. Also linked from the home page "Current parent" card and the footer.
- **News:** announcements stay in `src/data/news.json` (home page and News page both read it). Expired notices are left out at build time and now also hidden in the browser, so a notice cannot stay up past its date on a cached page.
- **Decisions confirmed by the school:** classes are Primary 1 to 5; Babatunde Awoyemi's title is Lead Consultant; placeholder text removed. `npm run check` now fails on "Primary 6" as well as the earlier placeholder phrases.

## Still not done
Cross-document view transitions (they need testing against the service worker and offline page).

## Tests run
`npm run build`, `npm run check`, eslint and 130 portal tests pass. New scripts smoke-tested in jsdom. **Not run:** Lighthouse, real-browser screenshots, screen-reader pass, offline and update-ready checks.

## Open questions for the school
1. Administrator, Bursar and PTA Chairman names (hidden until confirmed).
2. Which of E-payments and E-results are live?
3. Who maintains `src/data/news.json`?
