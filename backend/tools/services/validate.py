"""Upload validation: size, sanitized names, magic-byte type detection. Never trust the extension alone."""
from pathlib import Path

from django.conf import settings

from accounts.errors import ApiError
from files.storage import safe_name

MAGIC_IMAGE = (
    (b"\x89PNG\r\n\x1a\n", "png"), (b"\xff\xd8\xff", "jpg"), (b"GIF87a", "gif"), (b"GIF89a", "gif"),
    (b"BM", "bmp"), (b"II*\x00", "tiff"), (b"MM\x00*", "tiff"),
)
ZIP_KINDS = {"docx", "xlsx", "pptx"}
TEXT_KINDS = {"txt", "csv"}


def sniff(name, data):
    """Return one of image|pdf|docx|xlsx|pptx|txt|csv or None."""
    head = data[:16]
    if head.startswith(b"%PDF") or b"%PDF" in data[:1024]:
        return "pdf"
    for magic, _ in MAGIC_IMAGE:
        if head.startswith(magic):
            return "image"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image"
    ext = Path(name).suffix.lower().lstrip(".")
    if head.startswith(b"PK\x03\x04") and ext in ZIP_KINDS:
        return ext
    if ext in TEXT_KINDS and b"\x00" not in data[:4096]:
        return ext
    return None


def read_upload(up, allowed):
    """-> (safe_name, bytes, kind). `allowed` is an iterable of kinds."""
    limit = settings.MAX_UPLOAD_MB * 1024 * 1024
    if up.size > limit:
        raise ApiError(f"{up.name} is larger than {settings.MAX_UPLOAD_MB} MB", "file_too_large", 413)
    data = up.read()
    if not data:
        raise ApiError(f"{up.name} is empty", "empty_file", 400)
    name = safe_name(up.name)
    kind = sniff(name, data)
    if kind is None or kind not in allowed:
        raise ApiError(
            f"{name}: unsupported file type. Accepted: {', '.join(sorted(allowed))}", "unsupported_type", 415
        )
    return name, data, kind


def unique_name(name, used):
    p = Path(name)
    cand, i = name, 1
    while cand.lower() in used:
        i += 1
        cand = f"{p.stem}_{i}{p.suffix}"
    used.add(cand.lower())
    return cand
