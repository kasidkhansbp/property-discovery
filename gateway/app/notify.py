"""Tell the admin (via a Discord webhook) that someone new requested access.

Runs as a FastAPI background task after the sign-in response is sent, so a slow
or failing webhook never delays or breaks sign-in. Unset DISCORD_WEBHOOK_URL
turns it off.
"""

from __future__ import annotations

import logging

import requests

from . import config

log = logging.getLogger(__name__)


def notify_new_access_request(email: str, name: str | None) -> None:
    url = config.discord_webhook_url()
    if not url:
        return
    who = f"{name} ({email})" if name else email
    try:
        requests.post(
            url,
            json={"content": f"New access request on Property Discovery: **{who}**"},
            timeout=5,
        ).raise_for_status()
    except requests.RequestException:
        log.warning("Discord access-request notification failed", exc_info=True)
