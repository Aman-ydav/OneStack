from django.urls import path

from . import views

urlpatterns = [
    path("health/", views.health),
    path("me/", views.me),
    path("claim/", views.claim),
    path("dashboard/", views.dashboard),
]
