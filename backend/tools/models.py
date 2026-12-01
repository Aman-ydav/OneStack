import uuid

from django.db import models


class Job(models.Model):
    """A background tool run (Celery). Inputs live in MEDIA_ROOT/jobs/<id>/ until done."""

    PENDING, RUNNING, DONE, FAILED = "pending", "running", "done", "failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    guest_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    tool = models.CharField(max_length=40)
    status = models.CharField(max_length=10, default=PENDING)
    progress = models.PositiveSmallIntegerField(default=0)
    params = models.JSONField(default=dict)
    inputs = models.JSONField(default=list)  # [{"name": ..., "path": ...}]
    result = models.JSONField(null=True, blank=True)
    error = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
