# Documents and forms library

The page `documents.html` and the pages under `documents/` publish school documents as readable web pages with PDF (and, for forms, Word) downloads. Nothing here needs a terminal to *use*; the notes below are for whoever refreshes the documents.

## What is published, and what is not
Only documents meant for prospective parents, parents and pupils are published: prospectus, brochure, fee schedule, admission and parent forms, handbook and policies. The list lives in `tools/documents/catalog.py`.

**Never publish** staff, finance, HR, interview, disciplinary or management documents (payslips, PAYE, debtors register, loan papers, marking guides, appraisals, report cards, broadsheets, parent-specific letters). The build refuses to ship anything that mentions bank account details, payslips, a debtors register, PAYE or marking guides (see `scripts/check.mjs`). Bank details are deliberately not shown: they are shared by the school office and in Fees & Accounts.

## Refreshing a document
1. Put the updated Word, PowerPoint or Excel file in the document package folder (same names as before).
2. Run `python3 tools/documents/convert.py <folder containing docs_a and docs_b>` (needs python-docx, python-pptx, openpyxl and LibreOffice).
3. Commit the changes in `src/documents/`. The site build only reads those generated files.

To add a document, add it to `catalog.py` first. The fee page is generated from `Class_Invoices_2026-2027.xlsx`, and the script stops if the school-fee subtotals no longer match the printed bills.

## How it is built
`scripts/build.mjs` turns `src/documents/catalog.json` into the library page and one page per document, and copies the files to `documents/files/`. These files are not pre-cached by the service worker, so installing the site stays light.
