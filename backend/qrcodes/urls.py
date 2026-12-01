from django.urls import path

from . import views

urlpatterns = [
    path("", views.qr_root),
    path("from-file/", views.qr_from_file),
    path("<uuid:pk>/", views.qr_detail),
]
