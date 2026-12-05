"""Gateway configuration — read once from the environment at startup.

The DSN is the same ``POSTGRES_DSN`` the ingestion services use (see the repo
``.env``), so the API reads the very database the pipelines write. We only read
the environment here; the ``.env`` file is loaded opportunistically if
python-dotenv is installed, so running ``uvicorn`` from the repo root picks it
up in development without the dependency being mandatory in production (where
the variable is set for real).
"""

from __future__ import annotations

import os

try:  # optional dev convenience; absent in a bare production image
    from dotenv import load_dotenv

    load_dotenv()
except ModuleNotFoundError:  # pragma: no cover - trivial fallback
    pass


def postgres_dsn() -> str:
    """The serving-database DSN, or a clear error if it isn't configured."""
    dsn = os.getenv("POSTGRES_DSN")
    if not dsn:
        raise RuntimeError(
            "POSTGRES_DSN is not set. Export it or add it to the repo .env "
            "(same DSN the ingestion services use), e.g. "
            "postgresql://user:pass@localhost:5433/property_discovery"
        )
    return dsn


# ---- Google sign-in + access gating ----------------------------------------
#
# Read on every call (they are cheap) rather than cached at import, so tests can
# set them with monkeypatch and a missing value only fails the auth routes.


def _required(name: str, hint: str) -> str:
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"{name} is not set. {hint}")
    return value


def _csv(name: str) -> list[str]:
    return [v.strip() for v in os.getenv(name, "").split(",") if v.strip()]


def google_client_id() -> str:
    """The OAuth Web client ID; Google ID tokens must be issued for it."""
    return _required(
        "GOOGLE_CLIENT_ID",
        "Copy it from Google Cloud Console -> APIs & Services -> Credentials.",
    )


def session_secret() -> str:
    """Key that signs the session cookie. Changing it signs everyone out."""
    return _required(
        "SESSION_SECRET",
        'Generate one: python -c "import secrets; print(secrets.token_urlsafe(48))"',
    )


def admin_emails() -> set[str]:
    """Google emails that become approved admins on sign-in (lower-cased)."""
    return {e.lower() for e in _csv("ADMIN_EMAILS")}


def frontend_origins() -> list[str]:
    """Origins allowed to call the API with the session cookie (CORS)."""
    return _csv("FRONTEND_ORIGINS") or ["http://localhost:5173"]


def discord_webhook_url() -> str | None:
    """Webhook pinged when a new user requests access; unset disables it."""
    return os.getenv("DISCORD_WEBHOOK_URL", "").strip() or None


def session_cookie_secure() -> bool:
    """Send the cookie over HTTPS only. Defaults on unless every origin is http
    (local development); override with SESSION_COOKIE_SECURE=true/false."""
    raw = os.getenv("SESSION_COOKIE_SECURE", "").strip().lower()
    if raw in {"true", "1", "yes"}:
        return True
    if raw in {"false", "0", "no"}:
        return False
    return any(o.startswith("https://") for o in frontend_origins())
