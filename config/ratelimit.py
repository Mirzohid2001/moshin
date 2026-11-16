"""IP-based form rate limiting (cache-backed)."""

from django.core.cache import cache

# Max POSTs per IP per window
FORM_RATE_LIMIT = 5
FORM_RATE_WINDOW = 60 * 60 * 24  # 1 day


def client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        # First hop is the original client when behind a trusted proxy
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR") or "unknown"


def _cache_key(scope, ip):
    return f"form_rl:{scope}:{ip}"


def is_rate_limited(request, scope="form"):
    """Return True if this IP has already hit the limit for `scope`."""
    key = _cache_key(scope, client_ip(request))
    return int(cache.get(key) or 0) >= FORM_RATE_LIMIT


def hit_rate_limit(request, scope="form"):
    """Increment counter after a form POST. Returns (allowed, remaining)."""
    key = _cache_key(scope, client_ip(request))
    count = cache.get(key)
    if count is None:
        cache.set(key, 1, FORM_RATE_WINDOW)
        return True, FORM_RATE_LIMIT - 1
    count = int(count)
    if count >= FORM_RATE_LIMIT:
        return False, 0
    try:
        cache.incr(key)
    except ValueError:
        cache.set(key, count + 1, FORM_RATE_WINDOW)
    return True, FORM_RATE_LIMIT - (count + 1)


RATE_LIMIT_MESSAGE = (
    "Слишком много отправок с вашего адреса. "
    f"Можно отправить не более {FORM_RATE_LIMIT} сообщений в сутки. "
    "Попробуйте позже."
)
