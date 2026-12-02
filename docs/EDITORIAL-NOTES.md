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

## Open points after the move to kbischools.com.ng
- The old SchoolsFocus site (result checker, LMS, CBT) is no longer linked. Results and e-learning now point to the KBI Portal. There is no replacement for computer-based testing yet; the ICT and Academics pages still describe CBT, so reword or remove those lines once the school decides.
- The fee schedule is built from the class invoices. Five textbook prices (Nursery 2, Primary 1 to 4) are ₦480 lower on the invoices than on the printed Primary bill. Confirm which is right, correct the source file and re-run `tools/documents/convert.py`.
- The invoices say at least 50% before resumption; the printed bill says 100%. The public fee page leaves the rule out until the school decides.
