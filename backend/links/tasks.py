import hashlib
from urllib.parse import urlparse

from celery import shared_task
from django.db.models import F

from links.models import Click, ShortLink


@shared_task(name="links.tasks.record_click")
def record_click(link_id, referrer, user_agent, ip):
    from user_agents import parse

    ua = parse(user_agent or "")
    if ua.is_bot:
        device = "Bot"
    elif ua.is_tablet:
        device = "Tablet"
    elif ua.is_mobile:
        device = "Mobile"
    else:
        device = "Desktop"
    host = urlparse(referrer).netloc if referrer else ""
    visitor = hashlib.sha256(f"{ip}|{user_agent}".encode()).hexdigest()[:32]
    Click.objects.create(
        link_id=link_id, referrer=host[:200] or "Direct", device=device,
        browser=(ua.browser.family or "Other")[:60], os=(ua.os.family or "Other")[:60], visitor=visitor,
    )
    ShortLink.objects.filter(pk=link_id).update(click_count=F("click_count") + 1)
