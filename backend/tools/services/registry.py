"""Tool registry: one place that maps a tool name to its validation + processing functions."""
from dataclasses import dataclass
from typing import Callable, Optional

from tools.services import docs, images, pdf


@dataclass
class Tool:
    name: str
    allowed: tuple
    clean: Callable
    run: Callable
    min_files: int = 1
    max_files: int = 1
    check: Optional[Callable] = None


TOOLS = {
    t.name: t
    for t in [
        Tool("image.convert", ("image",), images.clean_convert, images.convert, 1, 30),
        Tool("image.resize", ("image",), images.clean_resize, images.resize, 1, 30),
        Tool("image.compress", ("image",), images.clean_compress, images.compress, 1, 30),
        Tool("pdf.merge", ("pdf",), pdf.clean_none, pdf.merge, 2, 30),
        Tool("pdf.split", ("pdf",), pdf.clean_split, pdf.split),
        Tool("pdf.rotate", ("pdf",), pdf.clean_rotate, pdf.rotate),
        Tool("pdf.organize", ("pdf",), pdf.clean_organize, pdf.organize),
        Tool("pdf.compress", ("pdf",), pdf.clean_compress, pdf.compress),
        Tool("pdf.to_images", ("pdf",), pdf.clean_to_images, pdf.to_images),
        Tool("pdf.extract_text", ("pdf",), pdf.clean_none, pdf.extract_text),
        Tool("pdf.from_images", ("image",), pdf.clean_from_images, pdf.from_images, 1, 50),
        Tool("docs.convert", ("docx", "pptx", "xlsx", "txt", "csv", "pdf"), docs.clean, docs.convert, 1, 1, docs.check),
    ]
}

# URL path segment -> tool name (POST /api/tools/<path>/)
URL_PATHS = {
    "image/convert": "image.convert",
    "image/resize": "image.resize",
    "image/compress": "image.compress",
    "pdf/merge": "pdf.merge",
    "pdf/split": "pdf.split",
    "pdf/rotate": "pdf.rotate",
    "pdf/organize": "pdf.organize",
    "pdf/compress": "pdf.compress",
    "pdf/to-images": "pdf.to_images",
    "pdf/extract-text": "pdf.extract_text",
    "pdf/from-images": "pdf.from_images",
    "docs/convert": "docs.convert",
}
