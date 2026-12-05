# Documents and forms library

The page `documents.html` and the pages under `documents/` publish school documents as readable web pages with PDF (and, for forms, Word) downloads. Nothing here needs a terminal to *use*; the notes below are for whoever refreshes the documents.

## What is published, and what is not
Only documents meant for prospective parents, parents and pupils are published: prospectus, brochure, fee schedule, admission and parent forms, handbook and policies. The list lives in `tools/documents/catalog.py`.

**Never publish** staff, finance, HR, interview, disciplinary or management documents (payslips, PAYE, debtors register, loan papers, marking guides, appraisals, report cards, broadsheets, parent-specific letters). The build refuses to ship anything that mentions bank account details, payslips, a debtors register, PAYE or marking guides (see `scripts/check.mjs`). Bank details are deliberately not shown: they are shared by the school office and in Fees & Accounts.

## Refreshing a document
1. Put the updated Word, PowerPoint or Excel file in the document package folder (same names as before).
2. Run `python3 tools/documents/convert.py <folder containing docs_a and docs_b>` (needs python-docx, python-pptx, openpyxl and LibreOffice).
3. Commit the changes in `src/documents/`. The site build only reads those generated files.

To add a document, add it to `catalog.py` first. The fee page is generated from `Invoice_Fee_Breakdown_2026-2027.xlsx`, and the script stops if the workbook layout changes.

## How it is built
`scripts/build.mjs` turns `src/documents/catalog.json` into the library page and one page per document, and copies the files to `documents/files/`. These files are not pre-cached by the service worker, so installing the site stays light.

## Print-ready PDFs

If a folder called `docs_pdf` sits beside `docs_a` and `docs_b` (same sub-folders, same file names, `.pdf` instead of `.docx`), the converter uses those PDFs for the downloads, exactly as the school exported them. Any document without a matching PDF there is converted by LibreOffice instead. The on-screen reading text always comes from the Word or PowerPoint file.
