from django.core.management.base import BaseCommand

from files.cleanup import cleanup_expired


class Command(BaseCommand):
    help = "Delete expired temporary files and old jobs"

    def handle(self, *args, **opts):
        self.stdout.write(f"Removed: {cleanup_expired()}")
