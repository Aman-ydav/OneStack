from celery import shared_task

from files.cleanup import cleanup_expired


@shared_task(name="files.tasks.cleanup_expired_task")
def cleanup_expired_task():
    return cleanup_expired()
