"""Storage layer: Cloudinary when configured, local media otherwise."""
import io
import mimetypes
import re
import shutil
import urllib.request
import uuid
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.utils import timezone

from files.models import StoredFile

CLOUDINARY_IMAGE_EXT = {"png", "jpg", "jpeg", "webp", "gif", "bmp", "tiff", "tif"}


MIME_BY_EXT = {
    "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp", "gif": "image/gif",
    "bmp": "image/bmp", "tiff": "image/tiff", "tif": "image/tiff", "pdf": "application/pdf", "zip": "application/zip",
    "txt": "text/plain; charset=utf-8", "csv": "text/csv; charset=utf-8",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
}


def guess_mime(name):
    return MIME_BY_EXT.get(Path(name).suffix.lower().lstrip("."), mimetypes.guess_type(name)[0] or "application/octet-stream")


def safe_name(name, default="file"):
    name = Path(str(name)).name
    name = re.sub(r"[^\w.\- ]+", "_", name, flags=re.UNICODE).strip(" .")
    return (name or default)[:120]


def kind_for(name, mime=""):
    ext = Path(name).suffix.lower().lstrip(".")
    if mime.startswith("image/") or ext in CLOUDINARY_IMAGE_EXT:
        return "image"
    if ext == "pdf" or mime == "application/pdf":
        return "pdf"
    if ext in ("zip",):
        return "zip"
    if ext in ("txt", "csv"):
        return "text"
    if ext in ("docx", "xlsx", "pptx", "doc", "xls", "ppt"):
        return "doc"
    return "other"


def _cloudinary():
    import cloudinary

    cloudinary.config(secure=True)
    return cloudinary


def expiry_for(identity):
    now = timezone.now()
    if identity is not None and identity.is_authenticated:
        return now + timedelta(days=settings.USER_FILE_RETENTION_DAYS)
    return now + timedelta(hours=settings.GUEST_FILE_RETENTION_HOURS)


def save_file(identity, data, name, tool="", original_name="", original_size=0, mime=None):
    """Persist bytes, return a StoredFile row."""
    name = safe_name(name)
    mime = mime or guess_mime(name)
    fid = uuid.uuid4()
    kind = kind_for(name, mime)
    row = StoredFile(
        id=fid, tool=tool, name=name, original_name=safe_name(original_name, "") if original_name else "",
        original_size=original_size, mime=mime, kind=kind, size=len(data), expires_at=expiry_for(identity),
    )
    if identity is not None:
        row.owner_id = identity.user_id
        row.guest_id = identity.guest_id
    ext = Path(name).suffix.lower().lstrip(".")
    if settings.CLOUDINARY_CONFIGURED:
        import cloudinary.uploader

        _cloudinary()
        is_image = ext in CLOUDINARY_IMAGE_EXT
        public_id = f"onestack/{fid}" + ("" if is_image else f"/{name}")
        res = cloudinary.uploader.upload(
            io.BytesIO(data), public_id=public_id, resource_type="image" if is_image else "raw",
            overwrite=False, unique_filename=False,
        )
        row.storage, row.key = "cloudinary", res["public_id"]
        row.resource_type = res.get("resource_type", "image" if is_image else "raw")
        row.remote_url = res["secure_url"]
    else:
        rel = f"outputs/{fid}/{name}"
        target = Path(settings.MEDIA_ROOT) / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        row.storage, row.key = "local", rel
    row.save()
    return row


def read_bytes(row):
    if row.storage == "local":
        return (Path(settings.MEDIA_ROOT) / row.key).read_bytes()
    with urllib.request.urlopen(row.remote_url, timeout=30) as r:  # noqa: S310 (our own Cloudinary URL)
        return r.read()


def delete_file(row):
    try:
        if row.storage == "local":
            shutil.rmtree((Path(settings.MEDIA_ROOT) / row.key).parent, ignore_errors=True)
        elif settings.CLOUDINARY_CONFIGURED:
            import cloudinary.uploader

            _cloudinary()
            cloudinary.uploader.destroy(row.key, resource_type=row.resource_type or "image", invalidate=True)
    finally:
        row.delete()
