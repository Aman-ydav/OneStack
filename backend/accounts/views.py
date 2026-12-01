from datetime import timedelta

from django.conf import settings
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.errors import ApiError
from accounts.permissions import IsSignedIn
from files.models import StoredFile
from files.serializers import file_out
from links.models import Click, ShortLink
from links.serializers import link_out
from qrcodes.models import QRCode
from qrcodes.serializers import qr_out


@api_view(["GET"])
def root(request):
    return Response({"service": "OneStack API", "ok": True, "health": "/api/health/"})


@api_view(["GET"])
def health(request):
    return Response({"ok": True})


@api_view(["GET"])
def me(request):
    u = request.user
    return Response({
        "authenticated": u.is_authenticated,
        "user": {"id": u.user_id, "email": u.email} if u.is_authenticated else None,
        "limits": {
            "max_upload_mb": settings.MAX_UPLOAD_MB,
            "guest_file_retention_hours": settings.GUEST_FILE_RETENTION_HOURS,
            "user_file_retention_days": settings.USER_FILE_RETENTION_DAYS,
            "guest_link_days": settings.GUEST_LINK_DAYS,
        },
        "capabilities": {
            "libreoffice": bool(settings.LIBREOFFICE_PATH),
            "ghostscript": bool(settings.GHOSTSCRIPT_PATH),
            "cloudinary": settings.CLOUDINARY_CONFIGURED,
            "durable_storage": settings.SUPABASE_STORAGE_CONFIGURED or settings.CLOUDINARY_CONFIGURED,
            "async_jobs": True,
        },
    })


@api_view(["POST"])
@permission_classes([IsSignedIn])
def claim(request):
    u = request.user
    if not u.guest_id:
        raise ApiError("No guest session to claim", "no_guest_session")
    guest = {"guest_id": u.guest_id, "owner_id": ""}
    now = timezone.now()
    retention = timedelta(days=settings.USER_FILE_RETENTION_DAYS)
    links = ShortLink.objects.filter(**guest).update(owner_id=u.user_id, guest_id="")
    qr = QRCode.objects.filter(**guest).update(owner_id=u.user_id, guest_id="")
    files = StoredFile.objects.filter(**guest).filter(expires_at__gt=now).update(
        owner_id=u.user_id, guest_id="", expires_at=now + retention
    )
    return Response({"links": links, "qr": qr, "files": files})


@api_view(["GET"])
@permission_classes([IsSignedIn])
def dashboard(request):
    uid = request.user.user_id
    now = timezone.now()
    links = ShortLink.objects.filter(owner_id=uid)
    files = StoredFile.objects.filter(owner_id=uid, expires_at__gt=now).exclude(tool="qr")
    since = now - timedelta(days=29)
    clicks = (
        Click.objects.filter(link__owner_id=uid, at__date__gte=since.date())
        .annotate(d=TruncDate("at")).values("d").annotate(c=Count("id"))
    )
    by_day = {r["d"]: r["c"] for r in clicks}
    series = []
    for i in range(30):
        d = (since + timedelta(days=i)).date()
        series.append({"date": d.isoformat(), "clicks": by_day.get(d, 0)})
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    month_files = StoredFile.objects.filter(owner_id=uid, created_at__gte=month_start).exclude(tool="qr")
    saved = sum(max(0, f.original_size - f.size) for f in month_files.filter(original_size__gt=0).only("size", "original_size"))
    return Response({
        "links": {
            "total": links.count(),
            "active": links.filter(is_active=True).exclude(expires_at__lt=now).count(),
            "clicks_total": links.aggregate(s=Sum("click_count"))["s"] or 0,
        },
        "qr": {"total": QRCode.objects.filter(owner_id=uid).count()},
        "files": {"total": files.count(), "storage_bytes": files.aggregate(s=Sum("size"))["s"] or 0},
        "usage": {"files_this_month": month_files.count(), "bytes_saved": saved},
        "clicks_by_day": series,
        "top_links": [link_out(l, request) for l in links.order_by("-click_count")[:5]],
        "recent_files": [file_out(f) for f in files.order_by("-created_at")[:8]],
        "recent_qr": [qr_out(q) for q in QRCode.objects.filter(owner_id=uid).order_by("-created_at")[:4]],
    })
