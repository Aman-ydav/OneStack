import shutil
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.utils import timezone

from files import storage
from files.models import StoredFile


def cleanup_expired():
    """Delete expired files (and their storage), old jobs and leftover job inputs."""
    from tools.models import Job

    now = timezone.now()
    n_files = 0
    for row in StoredFile.objects.filter(expires_at__lte=now).iterator():
        storage.delete_file(row)
        n_files += 1
    old = Job.objects.filter(created_at__lte=now - timedelta(days=1))
    for job in old.iterator():
        shutil.rmtree(Path(settings.MEDIA_ROOT) / "jobs" / str(job.id), ignore_errors=True)
    n_jobs = old.delete()[0]
    return {"files": n_files, "jobs": n_jobs}
