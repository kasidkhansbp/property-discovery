"""Model for ``users`` — who may sign in to the site, and what they may see.

One row per Google account (keyed by Google's stable ``sub`` id, not the email,
which a user can change). A row is created on someone's first Google sign-in
with status ``pending``; the admin then approves or rejects it on the Approvals
page. Status is checked on every API call, so approve/revoke take effect at once.

Statuses:
    pending  — signed in, waiting for review (sees the "being reviewed" screen)
    approved — may use the site
    rejected — never told; keeps seeing the pending screen
    revoked  — was approved, access removed; also sees the pending screen

Roles: ``user`` (Properties only) or ``admin`` (also Coverage, Data Quality and
Approvals). Admins are seeded from the ``ADMIN_EMAILS`` env var on sign-in.

Written by the gateway (``gateway/app``), not by any ingestion pipeline.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from ..base import Base

USER_STATUSES = ("pending", "approved", "rejected", "revoked")
USER_ROLES = ("user", "admin")


def _in_list(column: str, values: tuple[str, ...]) -> str:
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


class Users(Base):
    __tablename__ = "users"

    __table_args__ = (
        CheckConstraint(_in_list("status", USER_STATUSES), name="users_status_check"),
        CheckConstraint(_in_list("role", USER_ROLES), name="users_role_check"),
        # The Approvals page lists users by status (pending first).
        Index("users_status_idx", "status"),
        # Admin seeding and lookups match on email, case-insensitively.
        Index("users_email_lower_idx", text("lower(email)")),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    # Google's stable account id (the ID token's ``sub`` claim).
    google_sub: Mapped[str] = mapped_column(Text, nullable=False, unique=True)
    # Profile from the latest Google sign-in.
    email: Mapped[str] = mapped_column(Text, nullable=False)
    name: Mapped[str | None] = mapped_column(Text)
    picture_url: Mapped[str | None] = mapped_column(Text)

    status: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("'pending'")
    )
    role: Mapped[str] = mapped_column(Text, nullable=False, server_default=text("'user'"))

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("now()")
    )
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Audit of the latest approve/reject/revoke: when, and which admin did it.
    status_changed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status_changed_by: Mapped[int | None] = mapped_column(
        BigInteger, ForeignKey("users.id", name="users_status_changed_by_fkey")
    )
