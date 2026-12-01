import json
from datetime import timedelta

from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotAuthenticated
from rest_framework.response import Response

from accounts.errors import ApiError
from accounts.permissions import IsSignedIn
from accounts.scoping import owner_fields
from files import storage
from files.serializers import file_out
from links.models import ShortLink
from qrcodes import services
from qrcodes.models import QRCode
from qrcodes.serializers import qr_out, qr_payload
from tools.services.validate import read_upload

PAGE_SIZE = 20


def _truthy(v):
    return str(v).lower() in ("1", "true", "yes", "on")


def _save(request, kind, label, content, style, png):
    """Persist a QR for a signed-in user. The PNG goes through the storage layer (Cloudinary when configured)."""
    f = storage.save_file(request.user, png, f"qr-{kind}.png", tool="qr")
    f.expires_at = timezone.now() + timedelta(days=3650)
    f.save(update_fields=["expires_at"])
    return QRCode.objects.create(kind=kind, label=label[:200], content=content, style=style, png_file=f, **owner_fields(request.user))


@api_view(["GET", "POST"])
def qr_root(request):
    if request.method == "GET":
        if not request.user.is_authenticated:
            raise NotAuthenticated()
        qs = QRCode.objects.filter(owner_id=request.user.user_id).select_related("png_file")
        try:
            page = max(1, int(request.GET.get("page", 1)))
        except ValueError:
            page = 1
        return Response({"count": qs.count(), "results": [qr_out(q) for q in qs[(page - 1) * PAGE_SIZE: page * PAGE_SIZE]]})

    d = request.data
    style = services.normalize_style(d.get("style"))
    label = (d.get("label") or "").strip()
    kind = d.get("kind") or ""
    if d.get("link_id"):
        try:
            link = ShortLink.objects.get(pk=d["link_id"])
        except (ShortLink.DoesNotExist, ValueError):
            raise ApiError("Link not found", "not_found", 404)
        from links.serializers import link_out

        content, kind, default_label = link_out(link)["short_url"], "link", "Short link"
    else:
        content, default_label = services.build_content(kind, d.get("data"))
    label = label or default_label
    saved = None
    if _truthy(d.get("save")) and request.user.is_authenticated:
        png = services.render_png(content, style)
        saved = _save(request, kind, label, content, style, png)
    return Response(qr_payload(kind, label, content, style, saved), status=201 if saved else 200)


@api_view(["DELETE"])
@permission_classes([IsSignedIn])
def qr_detail(request, pk):
    try:
        row = QRCode.objects.get(pk=pk, owner_id=request.user.user_id)
    except (QRCode.DoesNotExist, ValueError):
        raise ApiError("QR code not found", "not_found", 404)
    if row.png_file:
        storage.delete_file(row.png_file)
    row.delete()
    return Response(status=204)


@api_view(["POST"])
def qr_from_file(request):
    up = request.FILES.get("file")
    if not up:
        raise ApiError("Choose an image or PDF", "validation_error", fields={"file": ["This field is required."]})
    name, data, kind = read_upload(up, allowed=("image", "pdf"))
    try:
        style = services.normalize_style(json.loads(request.data.get("style") or "{}"))
    except json.JSONDecodeError:
        raise ApiError("style must be JSON", "validation_error")
    stored = storage.save_file(request.user, data, name, tool="qr.file", original_name=name, original_size=len(data))
    f_out = file_out(stored)
    label = (request.data.get("label") or name)[:200]
    saved = None
    if _truthy(request.data.get("save")) and request.user.is_authenticated:
        png = services.render_png(f_out["url"], style)
        saved = _save(request, "file", label, f_out["url"], style, png)
    return Response({"qr": qr_payload("file", label, f_out["url"], style, saved), "file": f_out}, status=201)
