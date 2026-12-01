"""PDF tools: pypdf (merge/split/rotate/organize), PyMuPDF (images/text/compress), pikepdf + Ghostscript (compression), img2pdf."""
import io
import os
import subprocess
import tempfile
from pathlib import Path

import img2pdf
import pikepdf
import pymupdf as fitz
from django.conf import settings
from pypdf import PdfReader, PdfWriter
from pypdf.errors import PdfReadError
from PIL import Image

from accounts.errors import ApiError
from tools.services import images as img_svc
from tools.services.params import get_choice, get_int, parse_pages
from tools.services.validate import unique_name

MAX_PARTS = 200
MAX_RENDER_PAGES = 100


def _reader(name, data):
    try:
        r = PdfReader(io.BytesIO(data))
        if r.is_encrypted:
            raise ApiError(f"{name} is password-protected", "encrypted_pdf", 422)
        len(r.pages)
        return r
    except ApiError:
        raise
    except (PdfReadError, Exception):
        raise ApiError(f"{name} is not a readable PDF", "unprocessable", 422)


def _write(writer):
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def _stem(name):
    return Path(name).stem


# ---------------- merge
def clean_none(p):
    return {}


def merge(inputs, p):
    w = PdfWriter()
    pages = 0
    for name, data in inputs:
        r = _reader(name, data)
        w.append(r)
        pages += len(r.pages)
    return [("merged.pdf", _write(w), None)], {"pages": pages}


# ---------------- split
def clean_split(p):
    mode = get_choice(p, "mode", ("ranges", "every", "each"), "each")
    out = {"mode": mode}
    if mode == "ranges":
        if not str(p.get("ranges") or "").strip():
            raise ApiError("Enter page ranges like 1-3,5", "validation_error", fields={"ranges": ["Required."]})
        out["ranges"] = str(p["ranges"])
    if mode == "every":
        out["every"] = get_int(p, "every", lo=1, hi=1000, required=True)
    return out


def split(inputs, p):
    name, data = inputs[0]
    r = _reader(name, data)
    total = len(r.pages)
    groups = []
    if p["mode"] == "ranges":
        for part in p["ranges"].replace(" ", "").split(","):
            if part:
                groups.append((part, parse_pages(part, total, "ranges")))
    elif p["mode"] == "every":
        n = p["every"]
        for s in range(1, total + 1, n):
            e = min(total, s + n - 1)
            groups.append((f"{s}-{e}" if e > s else str(s), list(range(s, e + 1))))
    else:
        groups = [(str(i), [i]) for i in range(1, total + 1)]
    if len(groups) > MAX_PARTS:
        raise ApiError(f"That would create {len(groups)} files (max {MAX_PARTS})", "validation_error")
    used, outs = set(), []
    for label, pages in groups:
        w = PdfWriter()
        for n in pages:
            w.add_page(r.pages[n - 1])
        outs.append((unique_name(f"{_stem(name)}_pages_{label}.pdf", used), _write(w), 0))
    return outs, {"pages": total, "parts": len(outs)}


# ---------------- rotate
def clean_rotate(p):
    ang = get_int(p, "angle", lo=0, hi=270, required=True)
    if ang not in (90, 180, 270):
        raise ApiError("angle must be 90, 180 or 270", "validation_error", fields={"angle": ["Invalid angle."]})
    return {"angle": ang, "pages": str(p.get("pages") or "").strip()}


def rotate(inputs, p):
    name, data = inputs[0]
    r = _reader(name, data)
    total = len(r.pages)
    targets = set(parse_pages(p["pages"], total)) if p["pages"] else set(range(1, total + 1))
    w = PdfWriter()
    for i, page in enumerate(r.pages, 1):
        if i in targets:
            page.rotate(p["angle"])
        w.add_page(page)
    return [(f"{_stem(name)}_rotated.pdf", _write(w), 0)], {"pages": total}


# ---------------- organize
def clean_organize(p):
    if not str(p.get("order") or "").strip():
        raise ApiError("Enter the new page order, e.g. 3,1,2", "validation_error", fields={"order": ["Required."]})
    return {"order": str(p["order"])}


def organize(inputs, p):
    name, data = inputs[0]
    r = _reader(name, data)
    order = parse_pages(p["order"], len(r.pages), "order")
    w = PdfWriter()
    for n in order:
        w.add_page(r.pages[n - 1])
    return [(f"{_stem(name)}_organized.pdf", _write(w), 0)], {"pages": len(order)}


# ---------------- compress
LEVELS = {"low": (80, 2400, "/printer"), "medium": (60, 1600, "/ebook"), "high": (40, 1100, "/screen")}


def clean_compress(p):
    return {"level": get_choice(p, "level", tuple(LEVELS), "medium"), "target_kb": get_int(p, "target_kb", None, 1, 500000)}


def _ghostscript(data, level):
    if not settings.GHOSTSCRIPT_PATH:
        return None
    with tempfile.TemporaryDirectory() as td:
        src, dst = os.path.join(td, "in.pdf"), os.path.join(td, "out.pdf")
        Path(src).write_bytes(data)
        cmd = [
            settings.GHOSTSCRIPT_PATH, "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.5", f"-dPDFSETTINGS={LEVELS[level][2]}",
            "-dNOPAUSE", "-dQUIET", "-dBATCH", "-dSAFER", f"-sOutputFile={dst}", src,
        ]
        try:
            subprocess.run(cmd, check=True, timeout=180, capture_output=True)
            return Path(dst).read_bytes()
        except (subprocess.SubprocessError, OSError):
            return None


def _mupdf_images(data, level):
    """Downsample and re-encode embedded images with PyMuPDF + Pillow, then garbage-collect the file."""
    quality, max_dim, _ = LEVELS[level]
    doc = fitz.open(stream=data, filetype="pdf")
    seen = set()
    for page in doc:
        for img in page.get_images(full=True):
            xref, smask = img[0], img[1]
            if xref in seen or smask:  # skip images with soft masks (transparency)
                continue
            seen.add(xref)
            try:
                pix = fitz.Pixmap(doc, xref)
                if pix.n - pix.alpha > 3 or pix.alpha:
                    continue  # CMYK / alpha
                im = Image.frombytes("RGB" if pix.n - pix.alpha == 3 else "L", (pix.width, pix.height), pix.samples)
                if max(im.size) > max_dim:
                    im.thumbnail((max_dim, max_dim), Image.LANCZOS)
                buf = io.BytesIO()
                im.save(buf, "JPEG", quality=quality, optimize=True)
                if len(buf.getvalue()) < len(doc.xref_stream_raw(xref) or b"") or max(pix.width, pix.height) > max_dim:
                    page.replace_image(xref, stream=buf.getvalue())
            except Exception:
                continue
    out = doc.tobytes(garbage=4, deflate=True, clean=True, use_objstms=True)
    doc.close()
    return out


def _pikepdf_pass(data):
    try:
        with pikepdf.open(io.BytesIO(data)) as pdf:
            pdf.remove_unreferenced_resources()
            buf = io.BytesIO()
            pdf.save(buf, compress_streams=True, recompress_flate=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
            return buf.getvalue()
    except Exception:
        return data


def compress_bytes(data, level):
    engine, best = "none", data
    gs = _ghostscript(data, level)
    if gs and len(gs) < len(best):
        best, engine = gs, "ghostscript"
    try:
        mu = _mupdf_images(data, level)
        if len(mu) < len(best):
            best, engine = mu, "pymupdf"
    except Exception:
        pass
    pk = _pikepdf_pass(best)
    if len(pk) < len(best):
        best, engine = pk, engine + "+pikepdf" if engine != "none" else "pikepdf"
    return best, engine


def compress(inputs, p):
    name, data = inputs[0]
    r = _reader(name, data)
    pages = len(r.pages)
    order = ["low", "medium", "high"]
    levels = order[order.index(p["level"]):] if p["target_kb"] else [p["level"]]
    best, engine, used_level = data, "none", p["level"]
    for lv in levels:
        out, eng = compress_bytes(data, lv)
        used_level = lv
        if len(out) < len(best):
            best, engine = out, eng
        if not p["target_kb"] or len(best) <= p["target_kb"] * 1024:
            break
    return [(f"{_stem(name)}_compressed.pdf", best, 0)], {"level": used_level, "engine": engine, "pages": pages}


# ---------------- to images
def clean_to_images(p):
    return {
        "format": get_choice(p, "format", ("png", "jpg", "webp"), "png"),
        "dpi": get_int(p, "dpi", 150, 72, 300),
        "pages": str(p.get("pages") or "").strip(),
    }


def to_images(inputs, p):
    name, data = inputs[0]
    _reader(name, data)
    doc = fitz.open(stream=data, filetype="pdf")
    total = doc.page_count
    pages = parse_pages(p["pages"], total) if p["pages"] else list(range(1, total + 1))
    if len(pages) > MAX_RENDER_PAGES:
        raise ApiError(f"Select at most {MAX_RENDER_PAGES} pages", "validation_error", fields={"pages": ["Too many pages."]})
    used, outs = set(), []
    width = len(str(total))
    for n in pages:
        pix = doc[n - 1].get_pixmap(dpi=p["dpi"], alpha=False)
        if p["format"] == "png":
            blob = pix.tobytes("png")
        else:
            im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
            blob = img_svc.encode(im, p["format"], 90)
        ext = "jpg" if p["format"] == "jpg" else p["format"]
        outs.append((unique_name(f"{_stem(name)}_page_{str(n).zfill(width)}.{ext}", used), blob, 0))
    doc.close()
    return outs, {"pages": len(outs), "dpi": p["dpi"]}


# ---------------- text
def extract_text_str(data, name="file.pdf"):
    _reader(name, data)
    doc = fitz.open(stream=data, filetype="pdf")
    parts = []
    for i, page in enumerate(doc, 1):
        parts.append(f"--- Page {i} ---\n{page.get_text().strip()}")
    n = doc.page_count
    doc.close()
    return "\n\n".join(parts), n


def extract_text(inputs, p):
    name, data = inputs[0]
    text, pages = extract_text_str(data, name)
    body = "\n".join(t for t in text.splitlines() if not t.startswith("--- Page"))
    meta = {"pages": pages, "chars": len(body.strip()), "text_preview": body.strip()[:2000]}
    if not body.strip():
        meta["note"] = "No text layer found. This PDF may be scanned images."
    return [(f"{_stem(name)}.txt", text.encode("utf-8"), 0)], meta


# ---------------- images to pdf
PAGE_SIZES = {"a4": (595.28, 841.89), "letter": (612, 792)}


def clean_from_images(p):
    return {"page_size": get_choice(p, "page_size", ("fit", "a4", "letter"), "fit")}


def _prepare_image(name, data):
    """Normalise to something img2pdf accepts, keeping JPEGs lossless when possible."""
    im, src_ext = img_svc.open_image(name, data)
    try:
        exif_orientation = Image.open(io.BytesIO(data)).getexif().get(274, 1)
    except Exception:
        exif_orientation = 1
    if src_ext == "jpg" and im.mode in ("RGB", "L") and exif_orientation in (1, None):
        return data
    buf = io.BytesIO()
    img_svc._flatten(im).save(buf, "PNG")
    return buf.getvalue()


def from_images(inputs, p):
    blobs = [_prepare_image(n, d) for n, d in inputs]
    kwargs = {}
    if p["page_size"] != "fit":
        w, h = PAGE_SIZES[p["page_size"]]
        kwargs["layout_fun"] = img2pdf.get_layout_fun((w, h), fit=img2pdf.FitMode.into)
    try:
        pdf = img2pdf.convert(blobs, **kwargs)
    except Exception:
        raise ApiError("Could not build a PDF from those images", "unprocessable", 422)
    return [("images.pdf", pdf, None)], {"pages": len(blobs)}
