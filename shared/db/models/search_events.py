"""Model for ``search_events`` - one row per search a person typed and submitted.

Only deliberate searches are recorded. The search endpoint also serves property
page lookups, "Show more", reloads and Back; those requests don't carry
``submitted=true`` and leave no row here.

``query`` next to ``user_id`` is personal data: rows are deleted with their user.

Written by the gateway (``gateway/app/search_events_repo.py``), not by any
ingestion pipeline.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Integer,
    Text,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from ..base import Base


class SearchEvents(Base):
    __tablename__ = "search_events"

    __table_args__ = (
        CheckConstraint(
            "outcome IN ('ok', 'invalid', 'too_broad', 'error')",
            name="search_events_outcome_check",
        ),
        # One person's searches in time order; also serves the delete cascade.
        Index("search_events_user_searched_idx", "user_id", "searched_at"),
    )

    id: Mapped[int] = mapped_column(BigInteger, Identity(always=True), primary_key=True)
    user_id: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("users.id", name="search_events_user_id_fkey", ondelete="CASCADE"),
        nullable=False,
    )
    searched_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=text("now()")
    )
    # What the person typed, unchanged.
    query: Mapped[str] = mapped_column(Text, nullable=False)
    # How it was read (uprn / postcode / postcode_and_text / text); null if unusable.
    mode: Mapped[str | None] = mapped_column(Text)
    # ok        - ran (result_count may be 0)
    # invalid   - unusable as typed, e.g. too short
    # too_broad - cancelled by the search timeout
    # error     - our fault
    outcome: Mapped[str] = mapped_column(Text, nullable=False)
    # Rows returned, capped at the page size; has_more says whether more matched.
    # Both null unless outcome is ok.
    result_count: Mapped[int | None] = mapped_column(Integer)
    has_more: Mapped[bool | None] = mapped_column(Boolean)
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False)
