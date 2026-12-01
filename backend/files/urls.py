from django.urls import path

from . import views

urlpatterns = [
    path("", views.list_files),
    path("<uuid:pk>/", views.delete_file),
    path("<uuid:pk>/download/", views.download_file),
    path("<uuid:pk>/view/", views.view_file),
]
