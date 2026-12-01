import logging
import shutil
from pathlib import Path

from celery import shared_task
from django.conf import settings

from accounts.authentication import Identity
from accounts.errors import ApiError
from tools.models import Job
from tools.pipeline import execute

log = logging.getLogger(__name__)


def job_dir(job_id):
    return Path(settings.MEDIA_ROOT) / "jobs" / str(job_id)


@shared_task(name="tools.tasks.process_job")
def process_job(job_id):
    job = Job.objects.filter(pk=job_id).first()
    if not job:
        return
    job.status, job.progress = Job.RUNNING, 10
    job.save(update_fields=["status", "progress"])
    try:
        inputs = [(i["name"], Path(i["path"]).read_bytes()) for i in job.inputs]
        job.progress = 40
        job.save(update_fields=["progress"])
        identity = Identity(job.owner_id, guest_id=job.guest_id)
        job.result = execute(identity, job.tool, inputs, job.params)
        job.status, job.progress = Job.DONE, 100
    except ApiError as exc:
        job.status, job.error = Job.FAILED, exc.message[:500]
    except Exception:
        log.exception("Job %s failed", job_id)
        job.status, job.error = Job.FAILED, "Processing failed. The file may be corrupt or unsupported."
    finally:
        shutil.rmtree(job_dir(job_id), ignore_errors=True)
        job.inputs = []
        job.save()
