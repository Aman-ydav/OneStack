import uuid

from django.db import models


class ShortLink(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    guest_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    code = models.CharField(max_length=32, unique=True)
    is_custom_alias = models.BooleanField(default=False)
    target_url = models.URLField(max_length=2048)
    title = models.CharField(max_length=200, blank=True, default="")
    is_active = models.BooleanField(default=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    click_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class Click(models.Model):
    link = models.ForeignKey(ShortLink, on_delete=models.CASCADE, related_name="clicks")
    at = models.DateTimeField(auto_now_add=True, db_index=True)
    referrer = models.CharField(max_length=200, blank=True, default="")
    device = models.CharField(max_length=20, blank=True, default="")
    browser = models.CharField(max_length=60, blank=True, default="")
    os = models.CharField(max_length=60, blank=True, default="")
    visitor = models.CharField(max_length=40, blank=True, default="", db_index=True)

    class Meta:
        ordering = ["-at"]
