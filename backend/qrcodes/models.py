import uuid

from django.db import models


class QRCode(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    guest_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    kind = models.CharField(max_length=12)
    label = models.CharField(max_length=200, blank=True, default="")
    content = models.TextField()
    style = models.JSONField(default=dict)
    png_file = models.ForeignKey("files.StoredFile", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
