import os
from datetime import UTC, date, datetime, time


def today():
    override = (
        os.getenv("ACCOUNTABLE_TEST_TODAY")
        if os.getenv("ACCOUNTABLE_TEST") == "1"
        else None
    )
    return date.fromisoformat(override) if override else date.today()


def now():
    if os.getenv("ACCOUNTABLE_TEST") == "1" and os.getenv("ACCOUNTABLE_TEST_TODAY"):
        return datetime.combine(today(), time(12), UTC).isoformat(
            timespec="microseconds"
        )
    return datetime.now(UTC).isoformat(timespec="microseconds")
