"""IP-based form rate limiting — database-backed (works with multi-worker gunicorn)."""

from django.db import transaction
from django.db.models import F
from django.utils import timezone

# Max POSTs per IP per calendar day (shared across contact + order)
FORM_RATE_LIMIT = 5
FORM_RATE_SCOPE = "forms"

RATE_LIMIT_MESSAGE = (
    "Слишком много отправок с вашего адреса. "
    f"Можно отправить не более {FORM_RATE_LIMIT} сообщений в сутки. "
    "Попробуйте позже."
)


def client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()[:64]
    real_ip = request.META.get("HTTP_X_REAL_IP")
    if real_ip:
        return real_ip.strip()[:64]
    return (request.META.get("REMOTE_ADDR") or "unknown")[:64]


def hit_rate_limit(request, scope=FORM_RATE_SCOPE):
    """
    Atomically increment today's counter for this IP.
    Returns (allowed: bool, remaining: int).
    """
    from contact.models import FormRateBucket

    # Always use shared daily bucket so spam can't rotate endpoints
    scope = FORM_RATE_SCOPE
    ip = client_ip(request)
    day = timezone.localdate()

    with transaction.atomic():
        bucket, created = FormRateBucket.objects.select_for_update().get_or_create(
            scope=scope,
            ip=ip,
            day=day,
            defaults={"count": 0},
        )
        if bucket.count >= FORM_RATE_LIMIT:
            return False, 0
        FormRateBucket.objects.filter(pk=bucket.pk).update(count=F("count") + 1)
        remaining = FORM_RATE_LIMIT - (bucket.count + 1)
        return True, max(0, remaining)
