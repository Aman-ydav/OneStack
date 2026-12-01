"""Document conversion: LibreOffice headless when available, native fallback (python-docx / openpyxl / python-pptx + PyMuPDF)."""
import csv
import html as htmllib
import io
import statistics
import subprocess
import tempfile
from pathlib import Path

import pymupdf as fitz
from django.conf import settings
from docx import Document
from docx.shared import Inches, Pt
from docx.table import Table
from docx.text.paragraph import Paragraph
from openpyxl import Workbook, load_workbook
from pptx import Presentation

from accounts.errors import ApiError
from tools.services.params import get_choice
from tools.services import pdf as pdf_svc

FORMATS = {
    "docx": ["pdf", "txt"], "pptx": ["pdf", "txt"], "xlsx": ["pdf", "csv"],
    "txt": ["pdf", "docx"], "pdf": ["docx", "txt"], "csv": ["xlsx", "pdf"],
}
ALL_TARGETS = sorted({t for v in FORMATS.values() for t in v})
MAX_STORY_PAGES = 400
BASE_CSS = (
    "body{font-family:sans-serif;font-size:11pt;line-height:1.35}"
    "h1{font-size:20pt}h2{font-size:16pt}h3{font-size:13pt}h4,h5,h6{font-size:11pt}"
    "table{border-collapse:collapse}td,th{border:1px solid #999;padding:3px 5px;font-size:9pt;vertical-align:top}"
    "p{margin:0 0 6pt 0}"
)


def clean(p):
    return {"target": get_choice(p, "target", ALL_TARGETS)}


def check(kinds, p):
    """Called before queueing: source kind must support the requested target."""
    src = kinds[0]
    if p["target"] not in FORMATS.get(src, []):
        raise ApiError(
            f"Cannot convert {src.upper()} to {p['target'].upper()}. Options: {', '.join(FORMATS.get(src, [])) or 'none'}",
            "unsupported_conversion", 422,
        )


# ---------- shared helpers
def _text_of(data):
    for enc in ("utf-8-sig", "cp1252", "latin-1"):
        try:
            return data.decode(enc)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", "replace")


def html_to_pdf(html, mediabox=None, archive=None, landscape=False):
    mediabox = mediabox or fitz.paper_rect("a4-l" if landscape else "a4")
    where = mediabox + (44, 44, -44, -44)
    story = fitz.Story(html=html, user_css=BASE_CSS, archive=archive)
    buf = io.BytesIO()
    writer = fitz.DocumentWriter(buf)
    more, pages = 1, 0
    while more and pages < MAX_STORY_PAGES:
        dev = writer.begin_page(mediabox)
        more, _ = story.place(where)
        story.draw(dev)
        writer.end_page()
        pages += 1
    writer.close()
    return buf.getvalue()


def _e(s):
    return htmllib.escape(str(s if s is not None else ""))


def _table_html(rows):
    body = "".join("<tr>" + "".join(f"<td>{_e(c)}</td>" for c in r) + "</tr>" for r in rows)
    return f"<table>{body}</table>"


# ---------- LibreOffice
def libreoffice_to_pdf(name, data):
    if not settings.LIBREOFFICE_PATH:
        return None
    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / ("input" + Path(name).suffix.lower())
        src.write_bytes(data)
        profile = (Path(td) / "profile").as_uri()
        cmd = [
            settings.LIBREOFFICE_PATH, "--headless", "--norestore", "--nolockcheck", f"-env:UserInstallation={profile}",
            "--convert-to", "pdf", "--outdir", td, str(src),
        ]
        try:
            subprocess.run(cmd, check=True, timeout=180, capture_output=True)
            out = Path(td) / "input.pdf"
            return out.read_bytes() if out.exists() else None
        except (subprocess.SubprocessError, OSError):
            return None


# ---------- readers
def docx_blocks(data):
    doc = Document(io.BytesIO(data))
    for child in doc.element.body.iterchildren():
        tag = child.tag.rsplit("}", 1)[-1]
        if tag == "p":
            yield "p", Paragraph(child, doc)
        elif tag == "tbl":
            yield "t", Table(child, doc)


def docx_to_text(data):
    out = []
    for kind, b in docx_blocks(data):
        if kind == "p":
            out.append(b.text)
        else:
            for row in b.rows:
                out.append("\t".join(c.text.strip() for c in row.cells))
    return "\n".join(out)


def docx_to_html(data):
    parts = []
    for kind, b in docx_blocks(data):
        if kind == "t":
            parts.append(_table_html([[c.text for c in row.cells] for row in b.rows]))
            continue
        style = (b.style.name if b.style is not None else "") or ""
        runs = ""
        for r in b.runs:
            t = _e(r.text)
            if not t:
                continue
            if r.bold:
                t = f"<b>{t}</b>"
            if r.italic:
                t = f"<i>{t}</i>"
            if r.underline:
                t = f"<u>{t}</u>"
            runs += t
        if not runs:
            parts.append("<p>&nbsp;</p>")
            continue
        if style.startswith("List"):
            runs = "&bull; " + runs
        if style == "Title":
            tag = "h1"
        elif style.startswith("Heading"):
            lvl = "".join(ch for ch in style if ch.isdigit()) or "2"
            tag = f"h{min(6, max(1, int(lvl)))}"
        else:
            tag = "p"
        align = {1: "center", 2: "right", 3: "justify"}.get(b.alignment)
        attr = ' style="text-align:%s"' % align if align else ""
        parts.append(f"<{tag}{attr}>{runs}</{tag}>")
    return "<html><body>" + "".join(parts) + "</body></html>"


def xlsx_rows(data):
    wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    sheets = []
    for ws in wb.worksheets:
        rows = []
        for row in ws.iter_rows(values_only=True):
            if len(rows) >= 5000:
                break
            if row is None or all(c is None for c in row):
                if rows:
                    rows.append([])
                continue
            rows.append(["" if c is None else c for c in row])
        while rows and not rows[-1]:
            rows.pop()
        sheets.append((ws.title, rows))
    wb.close()
    return sheets


def pptx_slides(data):
    prs = Presentation(io.BytesIO(data))
    return prs, list(prs.slides)


def pptx_text(data):
    _, slides = pptx_slides(data)
    out = []
    for i, s in enumerate(slides, 1):
        out.append(f"--- Slide {i} ---")
        for sh in s.shapes:
            if sh.has_text_frame and sh.text_frame.text.strip():
                out.append(sh.text_frame.text.strip())
            if getattr(sh, "has_table", False) and sh.has_table:
                for row in sh.table.rows:
                    out.append("\t".join(c.text.strip() for c in row.cells))
        if s.has_notes_slide and s.notes_slide.notes_text_frame.text.strip():
            out.append("Notes: " + s.notes_slide.notes_text_frame.text.strip())
    return "\n".join(out)


def pptx_to_pdf_native(data):
    prs, slides = pptx_slides(data)
    ratio = (prs.slide_height or 5143500) / (prs.slide_width or 9144000)
    box = fitz.Rect(0, 0, 842, round(842 * ratio))
    out = fitz.open()
    for s in slides:
        arch = fitz.Archive()
        parts, n = [], 0
        for sh in s.shapes:
            try:
                if getattr(sh, "has_table", False) and sh.has_table:
                    parts.append(_table_html([[c.text for c in r.cells] for r in sh.table.rows]))
                elif sh.shape_type == 13 and sh.image.ext.lower() in ("png", "jpg", "jpeg", "gif", "bmp"):
                    n += 1
                    nm = f"img{n}.{sh.image.ext.lower()}"
                    arch.add(sh.image.blob, nm)
                    parts.append(f'<p><img src="{nm}" width="360"></p>')
                elif sh.has_text_frame and sh.text_frame.text.strip():
                    is_title = sh.is_placeholder and sh.placeholder_format.type in (1, 3)
                    for para in sh.text_frame.paragraphs:
                        t = para.text.strip()
                        if t:
                            parts.append(f"<h1>{_e(t)}</h1>" if is_title else f"<p>{_e(t)}</p>")
            except Exception:
                continue
        html = "<html><body>" + ("".join(parts) or "<p>&nbsp;</p>") + "</body></html>"
        sub = html_to_pdf(html, mediabox=box, archive=arch)
        out.insert_pdf(fitz.open(stream=sub, filetype="pdf"))
    buf = out.tobytes(garbage=3, deflate=True)
    out.close()
    return buf


# ---------- writers
def pdf_to_docx(data, name):
    pdf_svc._reader(name, data)
    src = fitz.open(stream=data, filetype="pdf")
    doc = Document()
    sizes = []
    for page in src:
        for b in page.get_text("dict")["blocks"]:
            for ln in b.get("lines", []):
                sizes += [s["size"] for s in ln["spans"] if s["text"].strip()]
    body = statistics.median(sizes) if sizes else 11
    for pno, page in enumerate(src):
        if pno:
            doc.add_page_break()
        for b in page.get_text("dict")["blocks"]:
            if b["type"] == 1:
                try:
                    doc.add_picture(io.BytesIO(b["image"]), width=Inches(min(6, max(1, (b["bbox"][2] - b["bbox"][0]) / 72))))
                except Exception:
                    pass
                continue
            spans = [s for ln in b.get("lines", []) for s in ln["spans"] if s["text"].strip()]
            if not spans:
                continue
            big = max(s["size"] for s in spans)
            para = doc.add_heading(level=1 if big >= body * 1.6 else 2) if big >= body * 1.25 else doc.add_paragraph()
            for ln in b["lines"]:
                for s in ln["spans"]:
                    run = para.add_run(s["text"])
                    if not para.style.name.startswith("Heading"):
                        run.bold = bool(s["flags"] & 16)
                        run.italic = bool(s["flags"] & 2)
                        run.font.size = Pt(max(7, min(24, s["size"])))
                para.add_run(" ")
    src.close()
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def txt_to_docx(text):
    doc = Document()
    for line in text.splitlines():
        doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def csv_rows(text):
    try:
        dialect = csv.Sniffer().sniff(text[:4096], delimiters=",;\t|")
    except csv.Error:
        dialect = csv.excel
    return list(csv.reader(io.StringIO(text), dialect))[:20000]


def _num(v):
    try:
        return int(v)
    except ValueError:
        try:
            return float(v)
        except ValueError:
            return v


def csv_to_xlsx(text):
    wb = Workbook()
    ws = wb.active
    for row in csv_rows(text):
        ws.append([_num(c) if c.strip() else None for c in row])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def rows_to_csv(rows):
    buf = io.StringIO()
    csv.writer(buf).writerows(rows)
    return buf.getvalue().encode("utf-8-sig")


# ---------- main
def convert(inputs, p):
    name, data = inputs[0]
    from tools.services.validate import sniff

    src = sniff(name, data)
    target = p["target"]
    check([src], p)
    stem = Path(name).stem
    out_name = f"{stem}.{target}"
    engine = "native"

    if target == "pdf":
        if src == "pdf":
            raise ApiError("File is already a PDF", "unsupported_conversion", 422)
        blob = libreoffice_to_pdf(name, data) if src in ("docx", "pptx", "xlsx", "csv", "txt") else None
        if blob:
            engine = "libreoffice"
        elif src == "docx":
            blob = html_to_pdf(docx_to_html(data))
        elif src == "pptx":
            blob = pptx_to_pdf_native(data)
        elif src == "xlsx":
            sheets = xlsx_rows(data)
            wide = max((len(r) for _, rows in sheets for r in rows), default=0) > 7
            html = "".join(f"<h2>{_e(t)}</h2>{_table_html(rows)}" for t, rows in sheets if rows)
            blob = html_to_pdf(f"<html><body>{html or '<p>Empty workbook</p>'}</body></html>", landscape=wide)
        elif src == "csv":
            rows = csv_rows(_text_of(data))
            wide = max((len(r) for r in rows), default=0) > 7
            blob = html_to_pdf(f"<html><body>{_table_html(rows)}</body></html>", landscape=wide)
        else:  # txt
            lines = _text_of(data).splitlines()
            html = "".join(f"<p style=\"font-family:monospace;font-size:10pt;margin:0\">{_e(l) or '&nbsp;'}</p>" for l in lines)
            blob = html_to_pdf(f"<html><body>{html}</body></html>")
    elif target == "txt":
        if src == "docx":
            blob = docx_to_text(data).encode("utf-8")
        elif src == "pptx":
            blob = pptx_text(data).encode("utf-8")
        else:  # pdf
            blob = pdf_svc.extract_text_str(data, name)[0].encode("utf-8")
    elif target == "csv":
        sheets = xlsx_rows(data)
        blob = rows_to_csv(sheets[0][1] if sheets else [])
    elif target == "docx":
        blob = pdf_to_docx(data, name) if src == "pdf" else txt_to_docx(_text_of(data))
    elif target == "xlsx":
        blob = csv_to_xlsx(_text_of(data))
    else:
        raise ApiError("Unsupported conversion", "unsupported_conversion", 422)
    return [(out_name, blob, 0)], {"source": src, "target": target, "engine": engine}
