import os
from datetime import date, datetime, time, timezone


def today():
    override = os.getenv("ACCOUNTABLE_TEST_TODAY") if os.getenv("ACCOUNTABLE_TEST") == "1" else None
    return date.fromisoformat(override) if override else date.today()


def now():
    if os.getenv("ACCOUNTABLE_TEST") == "1" and os.getenv("ACCOUNTABLE_TEST_TODAY"):
        return datetime.combine(today(), time(12), timezone.utc).isoformat(timespec="microseconds")
    return datetime.now(timezone.utc).isoformat(timespec="microseconds")
