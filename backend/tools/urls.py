from django.urls import path

from . import views

urlpatterns = [path("docs/formats/", views.docs_formats)] + [
    path(p + "/", view) for p, view in views.VIEWS.items()
]
