from django.urls import path

from . import views

urlpatterns = [
    path("", views.links_root),
    path("alias-available/", views.alias_available),
    path("<uuid:pk>/", views.link_detail),
    path("<uuid:pk>/analytics/", views.analytics),
]
