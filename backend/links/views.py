from datetime import timedelta

from django.conf import settings
from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from django.http import HttpResponseRedirect
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotAuthenticated
from rest_framework.response import Response

from accounts.errors import ApiError
from accounts.permissions import IsSignedIn
from accounts.scoping import owner_fields
from links import services
from links.models import Click, ShortLink
from links.serializers import link_out
from links.tasks import record_click

PAGE_SIZE = 20


def _expiry(value):
    if value in (None, ""):
        return None
    dt = parse_datetime(str(value))
    if not dt:
        raise ApiError("Invalid expiry date", "validation_error", fields={"expires_at": ["Invalid date."]})
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt)
    if dt <= timezone.now():
        raise ApiError("Expiry must be in the future", "validation_error", fields={"expires_at": ["Must be in the future."]})
    return dt


def _own(request, pk):
    try:
        return ShortLink.objects.get(pk=pk, owner_id=request.user.user_id)
    except (ShortLink.DoesNotExist, ValueError):
        raise ApiError("Link not found", "not_found", 404)


@api_view(["GET", "POST"])
def links_root(request):
    if request.method == "POST":
        return create_link(request)
    return list_links(request)


def create_link(request):
    d = request.data
    target = services.validate_target(d.get("target_url"))
    alias = (d.get("alias") or "").strip()
    if alias:
        problem = services.alias_problem(alias)
        if problem:
            raise ApiError(problem, "alias_unavailable", 409, {"alias": [problem]})
    expires = _expiry(d.get("expires_at")) if d.get("expires_at") else services.default_expiry(request.user)
    link = ShortLink.objects.create(
        code=alias or services.new_code(), is_custom_alias=bool(alias), target_url=target,
        title=(d.get("title") or "")[:200], expires_at=expires, **owner_fields(request.user),
    )
    return Response(link_out(link, request), status=201)


def list_links(request):
    if not request.user.is_authenticated:
        raise NotAuthenticated()
    qs = ShortLink.objects.filter(owner_id=request.user.user_id)
    q = request.GET.get("q", "").strip()
    if q:
        qs = qs.filter(Q(title__icontains=q) | Q(code__icontains=q) | Q(target_url__icontains=q))
    ordering = request.GET.get("ordering", "-created_at")
    qs = qs.order_by(ordering if ordering in ("-created_at", "created_at", "-click_count", "click_count") else "-created_at")
    try:
        page = max(1, int(request.GET.get("page", 1)))
    except ValueError:
        page = 1
    return Response({"count": qs.count(), "results": [link_out(l, request) for l in qs[(page - 1) * PAGE_SIZE: page * PAGE_SIZE]]})


@api_view(["PATCH", "DELETE"])
@permission_classes([IsSignedIn])
def link_detail(request, pk):
    link = _own(request, pk)
    if request.method == "DELETE":
        link.delete()
        return Response(status=204)
    d = request.data
    if "target_url" in d:
        link.target_url = services.validate_target(d["target_url"])
    if "title" in d:
        link.title = (d["title"] or "")[:200]
    if "is_active" in d:
        link.is_active = str(d["is_active"]).lower() in ("1", "true", "yes", "on")
    if "expires_at" in d:
        link.expires_at = _expiry(d["expires_at"])
    if "alias" in d and d["alias"] and d["alias"] != link.code:
        problem = services.alias_problem(d["alias"], exclude_id=link.pk)
        if problem:
            raise ApiError(problem, "alias_unavailable", 409, {"alias": [problem]})
        link.code, link.is_custom_alias = d["alias"], True
    link.save()
    return Response(link_out(link, request))


@api_view(["GET"])
def alias_available(request):
    alias = request.GET.get("alias", "").strip()
    problem = services.alias_problem(alias)
    return Response({"available": problem is None, **({"reason": problem} if problem else {})})


def _breakdown(qs, field, limit=8):
    rows = qs.values(field).annotate(c=Count("id")).order_by("-c")[:limit]
    return [{"name": r[field] or "Unknown", "clicks": r["c"]} for r in rows]


@api_view(["GET"])
@permission_classes([IsSignedIn])
def analytics(request, pk):
    link = _own(request, pk)
    try:
        days = min(365, max(1, int(request.GET.get("days", 30))))
    except ValueError:
        days = 30
    since = timezone.now() - timedelta(days=days - 1)
    qs = Click.objects.filter(link=link, at__date__gte=since.date())
    per_day = {r["d"]: r["c"] for r in qs.annotate(d=TruncDate("at")).values("d").annotate(c=Count("id"))}
    by_day = [
        {"date": (since + timedelta(days=i)).date().isoformat(), "clicks": per_day.get((since + timedelta(days=i)).date(), 0)}
        for i in range(days)
    ]
    return Response({
        "link": link_out(link, request),
        "total_clicks": qs.count(),
        "unique_visitors": qs.exclude(visitor="").values("visitor").distinct().count(),
        "by_day": by_day,
        "referrers": _breakdown(qs, "referrer"),
        "devices": _breakdown(qs, "device"),
        "browsers": _breakdown(qs, "browser"),
        "os": _breakdown(qs, "os"),
        "recent": [
            {"at": c.at.isoformat(), "referrer": c.referrer, "device": c.device, "browser": c.browser, "os": c.os}
            for c in qs.order_by("-at")[:20]
        ],
    })


def redirect_view(request, code):
    link = ShortLink.objects.filter(code=code).first() or ShortLink.objects.filter(code__iexact=code).first()
    if not link:
        return HttpResponseRedirect(f"{settings.FRONTEND_URL}/link-unavailable?reason=missing")
    state = services.link_state(link)
    if state != "ok":
        return HttpResponseRedirect(f"{settings.FRONTEND_URL}/link-unavailable?reason={state}")
    ip = request.META.get("HTTP_X_FORWARDED_FOR", request.META.get("REMOTE_ADDR", "")).split(",")[0].strip()
    record_click.delay(str(link.id), request.META.get("HTTP_REFERER", ""), request.META.get("HTTP_USER_AGENT", ""), ip)
    resp = HttpResponseRedirect(link.target_url)
    resp["Cache-Control"] = "no-store"
    return resp
