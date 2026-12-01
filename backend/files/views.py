from urllib.parse import quote

from django.http import FileResponse, Http404, HttpResponse
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response

from accounts.errors import ApiError
from accounts.scoping import owned_q
from files import storage
from files.models import StoredFile
from files.serializers import file_out

PAGE_SIZE = 20


@api_view(["GET"])
def list_files(request):
    qs = StoredFile.objects.filter(owned_q(request.user), expires_at__gt=timezone.now()).exclude(tool="qr")
    if request.GET.get("tool"):
        qs = qs.filter(tool__startswith=request.GET["tool"])
    try:
        page = max(1, int(request.GET.get("page", 1)))
    except ValueError:
        page = 1
    count = qs.count()
    rows = qs[(page - 1) * PAGE_SIZE: page * PAGE_SIZE]
    return Response({"count": count, "results": [file_out(r) for r in rows]})


@api_view(["DELETE"])
def delete_file(request, pk):
    try:
        row = StoredFile.objects.get(owned_q(request.user), pk=pk)
    except (StoredFile.DoesNotExist, ValueError):
        raise ApiError("File not found", "not_found", 404)
    storage.delete_file(row)
    return Response(status=204)


def _serve(pk, attachment):
    try:
        row = StoredFile.objects.get(pk=pk, expires_at__gt=timezone.now())
    except (StoredFile.DoesNotExist, ValueError):
        raise Http404("File not found or expired")
    disp = "attachment" if attachment else "inline"
    header = f"{disp}; filename*=UTF-8''{quote(row.name)}"
    if row.storage == "local":
        from pathlib import Path

        from django.conf import settings

        resp = FileResponse(open(Path(settings.MEDIA_ROOT) / row.key, "rb"), content_type=row.mime)
    else:
        resp = HttpResponse(storage.read_bytes(row), content_type=row.mime)
    resp["Content-Disposition"] = header
    resp["X-Content-Type-Options"] = "nosniff"
    return resp


@api_view(["GET"])
def download_file(request, pk):
    return _serve(pk, True)


@api_view(["GET"])
def view_file(request, pk):
    return _serve(pk, False)
