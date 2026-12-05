#!/usr/bin/env python3
"""
Turns the school's Word / PowerPoint / Excel documents into the files the website publishes.

For every document in catalog.py it writes, under src/documents/:
  content/<id>.html   clean, accessible text of the document (no styles, no scripts)
  files/kbi-<id>.pdf  a print-ready PDF
  files/kbi-<id>.docx the editable Word copy (forms only)
and it writes src/documents/catalog.json, which scripts/build.mjs reads.

This is a maintainer tool (needs python-docx, python-pptx, openpyxl and LibreOffice).
The website build itself needs none of them: it only reads the files written here.

  python3 tools/documents/convert.py /path/to/folder-with-docs_a-and-docs_b
"""
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

import docx
import openpyxl
from docx.oxml.ns import qn
from docx.table import Table, _Cell
from docx.text.paragraph import Paragraph
from docx.text.run import Run
from pptx import Presentation

sys.path.insert(0, str(Path(__file__).parent))
from catalog import CATEGORIES, DOCS  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src" / "documents"
UPDATED = "2026/2027 session"

BULLET = re.compile(r"^\s*[•▪●◦·]\s*")
BLANK = re.compile(r"_{3,}")
esc = lambda s: html.escape(s, quote=False)

KEEP_UPPER = {"KBI", "ICT", "PTA", "STEM", "SSS", "SSS1", "SSS2", "SSS3", "JSS", "JSS1", "JSS2", "JSS3", "BECE", "WAEC", "NECO", "JAMB",
              "NYSC", "NAPPS", "ID", "PG1", "PG2", "SMS", "CBT", "CCTV", "NB", "FAQ", "OK", "A", "B", "C", "D", "E", "F", "G", "H", "I", "II", "III", "IV"}
SMALL = {"to", "of", "and", "the", "a", "an", "in", "for", "on", "at", "with", "or", "by", "from", "as", "is", "be"}


def smart_case(text):
    """ALL-CAPS headings become Title Case; mixed-case headings are left alone."""
    letters = [c for c in text if c.isalpha()]
    if not letters or not all(c.isupper() for c in letters):
        return text
    words = re.split(r"(\s+)", text)
    out, first = [], True
    for w in words:
        core = re.sub(r"[^A-Za-z0-9&]", "", w)
        if not core or w.isspace():
            out.append(w)
            continue
        if core in KEEP_UPPER or re.fullmatch(r"[A-Z]\.?", core) or any(ch.isdigit() for ch in core):
            out.append(w)
            if re.fullmatch(r"[A-Z]\.?", core):
                continue  # section letters such as "A." do not count as the first word
        elif not first and core.lower() in SMALL:
            out.append(w.lower())
        else:
            out.append(w[:1] + w[1:].lower() if w[:1].isalpha() else re.sub(r"[A-Za-z]+", lambda m: m.group(0).capitalize(), w))
        first = False
    return "".join(out)


def head_html(segs):
    """Heading text: no bold wrapper, tidy capitals."""
    return esc(smart_case(plain(segs)))


# --------------------------------------------------------------------------- text
def segments(p):
    """Return [(bold, italic, text)] for a paragraph, merging neighbours with the same look."""
    segs = []
    for r_el in p._p.iter(qn("w:r")):
        r = Run(r_el, p)
        t = r.text
        if not t:
            continue
        b, i = bool(r.bold), bool(r.italic)
        if segs and segs[-1][0] == b and segs[-1][1] == i:
            segs[-1][2] += t
        else:
            segs.append([b, i, t])
    return segs


def inline_html(segs):
    out = []
    for b, i, t in segs:
        t = re.sub(r"[ \t]+", " ", t.replace(" ", " "))
        s = esc(t)
        s = BLANK.sub('<span class="blank" role="img" aria-label="blank space to write in"></span>', s)
        if not s.strip():
            out.append(s)
            continue
        lead = s[: len(s) - len(s.lstrip())]
        trail = s[len(s.rstrip()):]
        core = s.strip()
        if i:
            core = f"<em>{core}</em>"
        if b:
            core = f"<strong>{core}</strong>"
        out.append(lead + core + trail)
    return "".join(out).strip()


def plain(segs):
    return re.sub(r"\s+", " ", "".join(t for _, _, t in segs)).strip()


def all_bold(segs):
    real = [s for s in segs if s[2].strip()]
    return bool(real) and all(s[0] for s in real)


def classify(p):
    segs = segments(p)
    text = plain(segs)
    raw = "".join(t for _, _, t in segs)
    centered = p.alignment == 1
    if not text:
        # a paragraph that is only tabs is a ruled writing line on the printed form
        return ("line" if raw.strip("\n") and set(raw) <= {"\t", " "} and "\t" in raw else "skip"), segs
    m_num = re.match(r"^\s*(\d{1,2})[.)]\s*", raw)
    if m_num and segs and segs[0][0] and len(text) > 8 and not centered:
        rest = []
        first = True
        for sg in segs:
            t = sg[2]
            if first:
                t = re.sub(r"^\s*\d{1,2}[.)]\s*", "", t)
                first = False
                if not t.strip():
                    continue
                if sg[0] and re.fullmatch(r"\s*", t):
                    continue
            rest.append([sg[0] and not re.fullmatch(r"\s*\d{1,2}[.)]\s*", sg[2]), sg[1], t])
        # the bold number is gone; what is left keeps its own formatting
        return "oli", rest
    if BULLET.match(raw):
        stripped = []
        first = True
        for s in segs:
            t = s[2]
            if first:
                t = BULLET.sub("", t.lstrip(), count=1)
                if not t.strip():
                    continue
                first = False
            stripped.append([s[0], s[1], t])
        # a bold bullet glyph followed by normal text should not make the whole item bold
        return "li", stripped
    if centered and all_bold(segs) and len(text) <= 120:
        return "title", segs
    if centered:
        return "sub", segs
    if all_bold(segs) and len(text) <= 110 and not text.endswith((".", ",")):
        return "h", segs
    return "p", segs


# --------------------------------------------------------------------------- blocks
def blocks_of(doc_or_cell):
    parent = doc_or_cell.element.body if hasattr(doc_or_cell, "element") and hasattr(doc_or_cell.element, "body") else doc_or_cell._tc
    for el in parent.iterchildren():
        tag = el.tag.split("}")[1]
        if tag == "p":
            yield Paragraph(el, doc_or_cell)
        elif tag == "tbl":
            yield Table(el, doc_or_cell)


class Out:
    def __init__(self):
        self.parts = []
        self.ul = []
        self.ol = []
        self.last = None
        self.lines = 0

    def flush_ul(self):
        if self.ul:
            self.parts.append("<ul>" + "".join(f"<li>{x}</li>" for x in self.ul) + "</ul>")
            self.ul = []
        if self.ol:
            self.parts.append("<ol>" + "".join(f"<li>{x}</li>" for x in self.ol) + "</ol>")
            self.ol = []

    def flush_lines(self):
        if self.lines:
            self.parts.append('<div class="writing-lines" aria-hidden="true">' + "<span></span>" * min(self.lines, 8) + "</div>")
            self.lines = 0

    def add(self, kind, content):
        if kind == "li" and self.ol or kind == "oli" and self.ul:
            self.flush_ul()
        if kind not in ("li", "oli"):
            self.flush_ul()
        if kind != "line":
            self.flush_lines()
        if kind == "li":
            self.ul.append(content)
        elif kind == "oli":
            self.ol.append(content)
        elif kind == "line":
            self.lines += 1
        elif kind == "h":
            if self.last == "h":  # two headings in a row: the second is just emphasis
                self.parts.append(f"<p><strong>{content}</strong></p>")
            else:
                self.parts.append(f"<h2>{content}</h2>")
        elif kind == "sub":
            self.parts.append(f'<p class="doc-sub">{content}</p>')
        elif kind == "p":
            self.parts.append(f"<p>{content}</p>")
        elif kind == "raw":
            self.parts.append(content)
        self.last = kind

    def done(self):
        self.flush_ul()
        self.flush_lines()
        return "\n".join(self.parts)


def cell_html(cell):
    o = Out()
    for p in cell.paragraphs:
        kind, segs = classify(p)
        if kind in ("skip", "title"):
            if kind == "title":
                o.add("p", inline_html(segs))
            continue
        if kind == "line":
            continue
        if kind == "h":
            kind = "p"
        if kind == "sub":
            kind = "p"
        o.add(kind, inline_html(segs))
    return o.done()


def cell_is_bold(cell):
    segs = [s for p in cell.paragraphs for s in segments(p) if s[2].strip()]
    return bool(segs) and all(s[0] for s in segs)


def cell_shaded(tc):
    shd = tc.find(".//" + qn("w:shd"))
    if shd is None:
        return False
    fill = (shd.get(qn("w:fill")) or "auto").upper()
    return fill not in ("AUTO", "FFFFFF", "")


def row_cells(table, row):
    """Real cells of a row with their column span (merged cells are not repeated)."""
    cells = []
    for tc in row._tr.tc_lst:
        span = 1
        pr = tc.tcPr
        if pr is not None and pr.find(qn("w:gridSpan")) is not None:
            span = int(pr.find(qn("w:gridSpan")).get(qn("w:val")))
        cells.append((_Cell(tc, table), span))
    return cells


def table_html(table, label):
    rows = [row_cells(table, r) for r in table.rows]
    rows = [r for r in rows if r]
    if not rows:
        return ""
    ncols = max(sum(s for _, s in r) for r in rows)
    nrows = len(rows)

    # one-row tables are call-out boxes (vision / mission, tick-box choices)
    if nrows == 1:
        boxes = []
        for c, _ in rows[0]:
            h = cell_html(c)
            if h:
                boxes.append(f'<div class="doc-box">{h}</div>')
        return '<div class="doc-boxes">' + "".join(boxes) + "</div>" if boxes else ""

    first = rows[0]
    kv = (
        ncols == 2
        and all(len(r) == 2 for r in rows)
        and sum(cell_is_bold(r[0][0]) for r in rows) >= max(2, int(nrows * 0.6))
        and not any(cell_is_bold(r[1][0]) for r in rows if r[1][0].text.strip())
    )
    header = False
    if not kv and nrows > 1:
        filled = [c for c, _ in first if c.text.strip()]
        full_row = len(filled) == len(first) and len(first) >= 2
        header = full_row and (all(cell_is_bold(c) for c in filled) or all(cell_shaded(c._tc) for c, _ in first))

    out = [f'<div class="table-wrap" role="region" aria-label="{esc(label)}" tabindex="0"><table class="table doc-table">']
    for ri, r in enumerate(rows):
        is_head = header and ri == 0
        if is_head:
            out.append("<thead>")
        elif ri == (1 if header else 0):
            out.append("<tbody>")
        out.append("<tr>")
        for ci, (c, span) in enumerate(r):
            h = cell_html(c)
            attrs = f' colspan="{span}"' if span > 1 else ""
            if is_head:
                out.append(f'<th scope="col"{attrs}>{h}</th>')
            elif kv and ci == 0:
                out.append(f'<th scope="row"{attrs}>{h}</th>')
            else:
                out.append(f"<td{attrs}>{h}</td>")
        out.append("</tr>")
        if is_head:
            out.append("</thead>")
    out.append("</tbody></table></div>")
    return "".join(out)


def convert_docx(path, title):
    d = docx.Document(str(path))
    o = Out()
    seen_title = False
    n_table = 0
    last_head = title
    for b in blocks_of(d):
        if isinstance(b, Table):
            n_table += 1
            o.add("raw", table_html(b, f"{last_head}, table"))
            continue
        kind, segs = classify(b)
        if kind == "skip":
            continue
        if kind == "title" and not seen_title:
            seen_title = True  # the page heading already carries the title
            continue
        if kind == "title":
            kind = "h"
        if kind == "h":
            last_head = smart_case(plain(segs))
            o.add("h", head_html(segs))
        else:
            o.add(kind, inline_html(segs))
    body = o.done()
    return re.sub(r"\n{2,}", "\n", body)


# --------------------------------------------------------------------------- slides
def convert_pptx(path):
    prs = Presentation(str(path))
    out = []
    n = len(prs.slides._sldIdLst)
    for i, slide in enumerate(prs.slides, 1):
        shapes = list(slide.shapes)
        items = []
        for sh in shapes:
            if sh.has_text_frame:
                paras = [" ".join(x.text.split()) for x in sh.text_frame.paragraphs if x.text.strip()]
                paras = [x for x in paras if not x.upper().startswith("KNOWLEDGE BASE INTERNATIONAL SCHOOLS •")]  # repeated slide footer
                merged = []
                for x in paras:  # labels split over two lines, e.g. "CRÈCHE &" + "PLAYGROUP"
                    if merged and x.isupper() and merged[-1].isupper() and not re.search(r"\d", x + merged[-1]) and len(merged[-1]) < 20:
                        merged[-1] += " " + x
                    else:
                        merged.append(x)
                paras = [smart_case(x) for x in merged]
                if paras:
                    items.append(("t", paras))
            elif getattr(sh, "has_table", False) and sh.has_table:
                items.append(("tbl", [[c.text.strip() for c in r.cells] for r in sh.table.rows]))
        if not items:
            continue
        sec = []
        heading = None
        for kind, val in items:
            if kind == "t" and heading is None and len(" ".join(val)) <= 80:
                heading = smart_case(" ".join(val))
                continue
            if kind == "t":
                for t in val:
                    if re.fullmatch(r"\d{1,2}", t):
                        continue  # slide numbers
                    sec.append(f"<p>{esc(t)}</p>")
            else:
                rows = val
                sec.append('<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table class="table doc-table"><tbody>'
                           + "".join("<tr>" + "".join(f"<td>{esc(c)}</td>" for c in r) + "</tr>" for r in rows) + "</tbody></table></div>")
        if n > 1 and heading:
            out.append(f'<section class="doc-slide"><h2><span class="doc-slide-no">Slide {i}</span> {esc(heading)}</h2>' + "".join(sec) + "</section>")
        elif heading:
            out.append(f"<h2>{esc(heading)}</h2>" + "".join(sec))
        else:
            out.append("".join(sec))
    return "\n".join(out)


# --------------------------------------------------------------------------- fees
def naira(n):
    return f"₦{n:,.0f}"


def convert_fees(path):
    """One sheet, one row per class: columns are the fee items (the school's accurate invoice breakdown)."""
    ws = openpyxl.load_workbook(str(path), data_only=False).worksheets[0]
    header = [str(c.value).strip() if c.value else "" for c in ws[1]]
    while header and not header[-1]:
        header.pop()
    if header[-1] != "GRAND TOTAL":
        raise SystemExit("fee workbook: the last column must be GRAND TOTAL")
    labels = {
        "AD-FORM": "Admission / registration form", "TUITION": "Tuition fee", "PTA/EXAM": "PTA levy and examinations",
        "REPORT CARD": "Report card", "PRACTICALS": "Practicals", "TEXTBOOKS": "Textbooks", "NB & STAT": "Notebooks and stationery",
        "UNIFORM": "Uniform", "HOODY": "Hoody", "SPORTSWEAR": "Sportswear", "AFTERSCHOOL": "Afterschool programme (optional)",
        "EXCURSION": "Excursion", "EXTERNAL EXAMINATION": "External examination", "GRADUATION/ SPORTS/PARTY": "Graduation, sports and party",
    }
    school_fee_cols = ["AD-FORM", "TUITION", "PTA/EXAM", "REPORT CARD", "PRACTICALS"]
    classes = []
    for r in range(2, ws.max_row + 1):
        cls = ws.cell(r, 1).value
        if not cls:
            continue
        row = {}
        for ci, h in enumerate(header[1:-1], start=2):
            v = ws.cell(r, ci).value
            if v is None:
                v = 0
            if not isinstance(v, (int, float)):
                raise SystemExit(f"{cls}: {h} is not a number: {v!r}")
            row[h] = v
        unknown = [h for h in row if h not in labels]
        if unknown:
            raise SystemExit(f"fee workbook has a column this script does not know: {unknown}")
        classes.append((str(cls).strip(), row))

    sections = [("Crèche, Playgroup and Nursery", ("CRECHE", "PG", "NUR")), ("Primary", ("PRY",)), ("Junior Secondary (JSS)", ("JSS",)), ("Senior Secondary (SSS)", ("SSS",))]
    out = []
    covered = set()
    for name, prefixes in sections:
        group = [(c, r) for c, r in classes if c.startswith(prefixes)]
        covered.update(c for c, _ in group)
        if not group:
            continue
        head = "".join(f'<th scope="col" class="num">{esc(c)}</th>' for c, _ in group)
        body = []
        for col in labels:
            if not any(r.get(col) for _, r in group):
                continue
            cells = "".join(f'<td class="num">{naira(r[col]) if r.get(col) else "–"}</td>' for _, r in group)
            body.append(f'<tr><th scope="row">{esc(labels[col])}</th>{cells}</tr>')
        subs = [sum(r[c] for c in school_fee_cols) for _, r in group]
        tots = [sum(r.values()) for _, r in group]
        body.append('<tr class="total"><th scope="row">School fees only (admission form, tuition, PTA and exams, report card, practicals)</th>' + "".join(f'<td class="num"><strong>{naira(x)}</strong></td>' for x in subs) + "</tr>")
        body.append('<tr class="total"><th scope="row">Total if every item is taken</th>' + "".join(f'<td class="num"><strong>{naira(x)}</strong></td>' for x in tots) + "</tr>")
        sid = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()).strip("-")
        out.append(f'<h2 id="{sid}">{esc(name)}</h2>'
                   f'<div class="table-wrap" role="region" aria-label="Fees for {esc(name)}" tabindex="0"><table class="table doc-table doc-fees">'
                   f'<caption class="sr-only">Fees for {esc(name)}, First Term 2026/2027</caption>'
                   f'<thead><tr><th scope="col">Item</th>{head}</tr></thead><tbody>{"".join(body)}</tbody></table></div>')
    missing = [c for c, _ in classes if c not in covered]
    if missing:
        raise SystemExit(f"classes not placed in any fee section: {missing}")
    out.append('<h2>Notes</h2><ul>'
               '<li>These fees are for the First Term of the 2026/2027 session and are subject to review by management.</li>'
               '<li><strong>At least 50% of the fees must be paid by the first week of resumption.</strong></li>'
               '<li>Uniform, hoody, sportswear, textbooks, notebooks and stationery are bought separately at the school store. The afterschool programme is optional.</li>'
               '<li>External examination fees (BECE, WAEC, NECO, Common Entrance), where they apply, are communicated separately.</li>'
               '<li>For how to pay, and for the school&rsquo;s payment details, please ask the school office or use the Fees &amp; Accounts portal. We do not publish bank details on this website.</li>'
               '</ul>')
    return "\n".join(out)


# --------------------------------------------------------------------------- main
def to_pdf(sources, outdir):
    """Convert many files with a single LibreOffice start-up."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", tmp, *map(str, sources)],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=900)
        for f in Path(tmp).glob("*.pdf"):
            shutil.move(str(f), str(outdir / f.name))


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    src_root = Path(sys.argv[1])
    (OUT / "content").mkdir(parents=True, exist_ok=True)
    (OUT / "files").mkdir(parents=True, exist_ok=True)
    stage = Path(tempfile.mkdtemp())
    pdf_jobs = []
    entries = []
    for d in DOCS:
        src = src_root / d["src"]
        if not src.exists():
            raise SystemExit(f"missing source: {src}")
        if d["kind"] == "doc":
            body = convert_docx(src, d["title"])
        elif d["kind"] == "slides":
            body = convert_pptx(src)
        elif d["kind"] == "fees":
            body = convert_fees(src)
        else:
            raise SystemExit(f"unknown kind {d['kind']}")
        if "\x00" in body or re.search(r"\sstyle=|<script|\son[a-z]+=", body):
            raise SystemExit(f"{d['id']}: unsafe markup in converted content")
        (OUT / "content" / f"{d['id']}.html").write_text(body + "\n", encoding="utf-8")

        entry = {k: d[k] for k in ("id", "cat", "title", "desc", "who", "kind")}
        entry["words"] = len(re.sub(r"<[^>]+>", " ", body).split())
        if d["kind"] in ("doc", "slides"):
            entry["pdf"] = f"kbi-{d['id']}.pdf"
            # The school's own print-ready PDF (docs_pdf/<same folders>/<same name>.pdf) is used when it exists; otherwise LibreOffice makes one.
            official = src_root / "docs_pdf" / Path(*Path(d["src"]).parts[1:]).with_suffix(".pdf")
            if official.exists():
                shutil.copy(official, OUT / "files" / entry["pdf"])
            else:
                tmpname = stage / f"kbi-{d['id']}{src.suffix}"
                shutil.copy(src, tmpname)
                pdf_jobs.append(tmpname)
        if d.get("word"):
            shutil.copy(src, OUT / "files" / f"kbi-{d['id']}.docx")
            entry["docx"] = f"kbi-{d['id']}.docx"
        entries.append(entry)

    if pdf_jobs:
        to_pdf(pdf_jobs, OUT / "files")
    for e in entries:
        if "pdf" in e and not (OUT / "files" / e["pdf"]).exists():
            raise SystemExit(f"PDF was not produced for {e['id']}")

    cat = {"updated": UPDATED, "categories": [{"id": i, "title": t, "intro": n} for i, t, n in CATEGORIES], "documents": entries}
    (OUT / "catalog.json").write_text(json.dumps(cat, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Converted {len(entries)} documents into {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
