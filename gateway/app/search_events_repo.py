"""Writes to ``search_events`` (see ``shared/db/models/search_events.py``)."""

from __future__ import annotations

import logging

from psycopg_pool import ConnectionPool

log = logging.getLogger(__name__)

# Recording a search must never hold up a request for long when the pool is busy.
_POOL_WAIT_SECONDS = 2


def record_search(
    pool: ConnectionPool,
    *,
    user_id: int,
    query: str,
    mode: str | None,
    outcome: str,
    duration_ms: int,
    result_count: int | None = None,
    has_more: bool | None = None,
) -> None:
    """Save one submitted search. Never raises: a failure is logged and dropped,
    so it can't break the search itself."""
    try:
        with pool.connection(timeout=_POOL_WAIT_SECONDS) as conn:
            conn.execute(
                """
                INSERT INTO search_events
                    (user_id, query, mode, outcome, result_count, has_more, duration_ms)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                [user_id, query, mode, outcome, result_count, has_more, duration_ms],
            )
    except Exception:
        log.warning("could not record a search", exc_info=True)
