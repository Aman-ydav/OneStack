import uuid

from django.db import models


class StoredFile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    guest_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    tool = models.CharField(max_length=40, blank=True, default="")
    name = models.CharField(max_length=255)
    original_name = models.CharField(max_length=255, blank=True, default="")
    original_size = models.BigIntegerField(default=0)
    mime = models.CharField(max_length=120, default="application/octet-stream")
    kind = models.CharField(max_length=12, default="other")
    size = models.BigIntegerField(default=0)
    storage = models.CharField(max_length=12, default="local")  # local | cloudinary
    key = models.CharField(max_length=400)  # local relative path or Cloudinary public_id
    resource_type = models.CharField(max_length=8, blank=True, default="")  # cloudinary: image | raw
    remote_url = models.URLField(max_length=600, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        ordering = ["-created_at"]
