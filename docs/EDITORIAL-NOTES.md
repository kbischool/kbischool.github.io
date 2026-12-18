# Editorial notes

Facts and photos still waiting for confirmation from the school. These used to appear as "to confirm" boxes on the public pages; they now live here so visitors never see internal notes.

## Needs confirmation before you rely on it

- Administrator's and Bursar's real names and photos (current name in use: Bukola Christiana Adebunmi)
- Whether Babatunde Awoyemi's public title is "Consultant", "Manager" or "Lead Consultant". The staff table says "School Consultant", the Board card on About says "Consultant / Manager" and the homepage message says "Lead Consultant"
- PTA Chairman (the staff table says "To be confirmed")
- Official Mission and Vision wording, if the board has an approved version
- The founding story: founders, first location, first graduating class
- Which facilities are on campus today, and real photographs of each
- Full subject lists, current timetables and confirmed term dates for this session
- Fee schedule, sibling-discount percentage and scholarship thresholds (these change by session)
- Which of E-Portal, E-Payments, CBT and E-Results are live. The ICT page describes all four
- Whether Prevocational Skills is still active (confirmed only on an older microsite)
- Real alumni stories and photos
- Consent from any named student or staff member before publishing a name or photo. The news page names one student author

## Content intentionally left out

- A football state championship and a debate-club regional win appeared in one draft as confirmed but another draft flagged them as a sample template. They are not on the site. Add them back only with a source.

## Dates that will go out of date

- News: "Admission Open" and "School Resumption" are dated 31 Jul to 14 Sep 2026. Replace them with the next notices when they exist.
- Calendar months and recurring events on the Academics and News pages are typical, not a published timetable.

## Forms

Enquiry forms use FormSubmit. See the "enquiry forms" section in [DEPLOYMENT.md](DEPLOYMENT.md) for the one-time email confirmation.

## Photos

No campus photographs are in the repository. The Facilities page uses line icons until real photos are added (see [CUSTOMIZING.md](CUSTOMIZING.md)). Photos should be under 200 KB each, in `.webp` or `.jpg`.

## Decisions after the move to kbischools.com.ng
- The old SchoolsFocus site (result checker, LMS) is no longer linked. Results and e-learning point to the KBI Portal. The school runs its own computer-based tests, so the CBT wording on the ICT and Academics pages stays; there is no online CBT link.
- The public fee page is built from the school's accurate invoice breakdown (`Invoice_Fee_Breakdown_2026-2027.xlsx`). At least 50% of fees must be paid by the first week of resumption. Bank details are not published.
- Crèche school fees are ₦30,000 in that workbook (PTA/exam ₦2,000, no report card fee); the other classes match the printed bills.

## Open items added during the redesign
- **News is now data-driven.** Edit `src/data/news.json` only. The home page and News page both build from it. An `expires` date hides a notice automatically; `npm run check` warns when one has expired.
- **Student graduation speech:** the author's name was removed from the page until the school confirms the student (and parent) consent. Put the name back in `news.html` only after consent.
- **Babatunde Awoyemi's title** is shown as "Lead Consultant" everywhere, matching the prospectus, brochure and policies. The school must confirm this wording.
- **Primary 1-5 or Primary 1-6?** Site text and the prospectus say Primary 1-5; both application forms offer Primary 6. Not changed. Please confirm.
- **PTA Chairman, Administrator and Bursar names** are not shown until confirmed.
- **STEM demo** on the home page is labelled as a demo of what pupils learn. It does not run real code.
- **ICT status labels:** only the KBI Portal is marked "Live online" and CBT "On campus". E-payments and E-results are unlabelled until the school confirms they are live.
- **WhatsApp CTA / "Book a visit":** not added. Confirm that +234 812 690 9498 is the admissions line and that tours are offered.

## Photo shot-list (none exist yet; layouts work without them)
Hero (main gate or assembly), each class level in a lesson, STEM/robotics session, ICT lab, library, science laboratory, sports/Inter-House day, Graduation. Get written consent for any pupil or staff member shown. WebP under 200 KB each, in `src/assets/img/photos/`.
