import logging
from datetime import datetime, timezone

from firebase_admin import firestore

logger = logging.getLogger(__name__)

# per-day counters


def today() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def _day_ref():
    return firestore.client().collection("usage").document(today())


def _read_int(ref, field: str) -> int:
    return int((ref.get().to_dict() or {}).get(field, 0))


def total_today() -> int:
    try:
        return _read_int(_day_ref(), "total")
    except Exception:
        logger.error("usage read failed", exc_info=True)
        return 0


def counts(uid: str) -> tuple[int, int]:
    # fail open
    try:
        day = _day_ref()
        return _read_int(day, "total"), _read_int(day.collection("users").document(uid), "count")
    except Exception:
        logger.error("usage read failed", exc_info=True)
        return 0, 0


def record(uid: str) -> None:
    try:
        day = _day_ref()
        batch = firestore.client().batch()
        batch.set(day, {"total": firestore.Increment(1)}, merge=True)
        batch.set(day.collection("users").document(uid), {"count": firestore.Increment(1)}, merge=True)
        batch.commit()
    except Exception:
        logger.error("usage write failed", exc_info=True)
