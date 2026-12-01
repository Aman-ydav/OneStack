"""Storage layer. Where a file goes:

* images      -> Cloudinary when configured (free plan: 25 credits a month, 10 MB per image), otherwise below
* everything  -> Supabase Storage when configured (free plan: 1 GB, durable), otherwise the server disk
* the server disk is the last resort and is also the fallback whenever a remote upload fails

Why this matters on free hosting: free web services such as Render wipe their disk on every restart and sleep,
so anything kept only on disk would disappear while a signed-in user still expects it in their history.
"""
import io
import logging
import mimetypes
import re
import shutil
import urllib.parse
import urllib.request
import uuid
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.utils import timezone

from files.models import StoredFile

log = logging.getLogger(__name__)
CLOUDINARY_IMAGE_EXT = {"png", "jpg", "jpeg", "webp", "gif", "bmp", "tiff", "tif"}
SB_TIMEOUT = 60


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


# ---------------------------------------------------------------- Supabase Storage (REST, no extra dependency)
def _sb_request(method, path, data=None, content_type=None):
    """Call the Supabase Storage API with the server-side service key. Raises on any HTTP error."""
    req = urllib.request.Request(f"{settings.SUPABASE_URL}/storage/v1/{path}", data=data, method=method)
    req.add_header("Authorization", f"Bearer {settings.SUPABASE_SERVICE_KEY}")
    req.add_header("apikey", settings.SUPABASE_SERVICE_KEY)
    if content_type:
        req.add_header("Content-Type", content_type)
    with urllib.request.urlopen(req, timeout=SB_TIMEOUT) as r:  # noqa: S310 (our own Supabase project URL)
        return r.read()


def _sb_key(fid, ext):
    ext = re.sub(r"[^a-z0-9]", "", ext.lower())[:8]
    return f"outputs/{fid}" + (f".{ext}" if ext else "")


def _put_cloudinary(row, data):
    import cloudinary.uploader

    _cloudinary()
    res = cloudinary.uploader.upload(
        io.BytesIO(data), public_id=f"onestack/{row.id}", resource_type="image", overwrite=False, unique_filename=False,
    )
    row.storage, row.key = "cloudinary", res["public_id"]
    row.resource_type = res.get("resource_type", "image")
    row.remote_url = res["secure_url"]


def _put_supabase(row, data, ext):
    key = _sb_key(row.id, ext)
    _sb_request("POST", f"object/{settings.SUPABASE_BUCKET}/{urllib.parse.quote(key)}", data, row.mime.split(";")[0])
    row.storage, row.key = "supabase", key


def _put_local(row, data, name):
    rel = f"outputs/{row.id}/{name}"
    target = Path(settings.MEDIA_ROOT) / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    row.storage, row.key = "local", rel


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

    attempts = []
    if settings.CLOUDINARY_CONFIGURED and ext in CLOUDINARY_IMAGE_EXT:
        attempts.append(("cloudinary", lambda: _put_cloudinary(row, data)))
    if settings.SUPABASE_STORAGE_CONFIGURED:
        attempts.append(("supabase", lambda: _put_supabase(row, data, ext)))
    attempts.append(("local", lambda: _put_local(row, data, name)))

    for label, put in attempts:
        try:
            put()
            break
        except Exception as exc:  # a failed remote upload falls through to the next place
            if label == "local":
                raise
            log.warning("Storing %s in %s failed (%s); trying the next option", name, label, exc)
    row.save()
    return row


def read_bytes(row):
    if row.storage == "local":
        return (Path(settings.MEDIA_ROOT) / row.key).read_bytes()
    if row.storage == "supabase":
        return _sb_request("GET", f"object/authenticated/{settings.SUPABASE_BUCKET}/{urllib.parse.quote(row.key)}")
    with urllib.request.urlopen(row.remote_url, timeout=30) as r:  # noqa: S310 (our own Cloudinary URL)
        return r.read()


def delete_file(row):
    try:
        if row.storage == "local":
            shutil.rmtree((Path(settings.MEDIA_ROOT) / row.key).parent, ignore_errors=True)
        elif row.storage == "supabase":
            _sb_request("DELETE", f"object/{settings.SUPABASE_BUCKET}/{urllib.parse.quote(row.key)}")
        elif settings.CLOUDINARY_CONFIGURED:
            import cloudinary.uploader

            _cloudinary()
            cloudinary.uploader.destroy(row.key, resource_type=row.resource_type or "image", invalidate=True)
    except Exception as exc:  # the row must still go, even if the remote copy could not be removed now
        log.warning("Could not delete stored copy of %s (%s)", row.id, exc)
    finally:
        row.delete()
