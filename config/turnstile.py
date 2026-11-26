"""Cloudflare Turnstile verification for public forms."""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.parse
import urllib.request

from django.conf import settings

from config.ratelimit import client_ip

logger = logging.getLogger(__name__)

TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
TURNSTILE_ERROR_MESSAGE = (
    "Подтвердите, что вы не робот (Cloudflare), и отправьте форму ещё раз."
)


def turnstile_configured() -> bool:
    return bool(
        getattr(settings, "TURNSTILE_SITE_KEY", "")
        and getattr(settings, "TURNSTILE_SECRET_KEY", "")
    )


def verify_turnstile(request) -> bool:
    """
    Validate cf-turnstile-response from POST.
    Returns True when verification succeeds or captcha is intentionally skipped in DEBUG.
    """
    if not turnstile_configured():
        # Site stays usable until Turnstile keys are added in settings/env.
        logger.warning("Turnstile keys are not configured; skipping captcha check")
        return True

    token = (request.POST.get("cf-turnstile-response") or "").strip()
    if not token:
        return False

    payload = {
        "secret": settings.TURNSTILE_SECRET_KEY,
        "response": token,
        "remoteip": client_ip(request),
    }
    data = urllib.parse.urlencode(payload).encode("utf-8")
    req = urllib.request.Request(
        TURNSTILE_VERIFY_URL,
        data=data,
        method="POST",
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )

    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ValueError) as exc:
        logger.warning("Turnstile verify failed: %s", exc)
        return False

    return bool(body.get("success"))
