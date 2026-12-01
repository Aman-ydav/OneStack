from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from django.http import JsonResponse

from accounts.views import root
from links.views import redirect_view


def handler404(request, exception=None):
    return JsonResponse({"error": "Not found", "code": "not_found"}, status=404)


def handler500(request):
    return JsonResponse({"error": "Something went wrong on our side. Please try again.", "code": "server_error"}, status=500)


urlpatterns = [
    path("", root),
    path("s/<str:code>", redirect_view, name="short-redirect"),
    path("api/", include("accounts.urls")),
    path("api/links/", include("links.urls")),
    path("api/qr/", include("qrcodes.urls")),
    path("api/files/", include("files.urls")),
    path("api/tools/", include("tools.urls")),
    path("api/jobs/", include("tools.job_urls")),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
