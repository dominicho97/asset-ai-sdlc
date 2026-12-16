from sqlalchemy import select

from backend.app import clock
from backend.app.contracts import aggregate_cents
from backend.app.database import deals
from backend.app.services import activities as activity_service
from backend.app.services import deals as deal_service
from backend.app.services import pipeline


def month_key(day, offset=0):
    year, month = divmod(day.year * 12 + day.month - 1 + offset, 12)
    return f"{year:04d}-{month + 1:02d}"


def dashboard(conn, recent_limit):
    today = clock.today()
    board = pipeline.board(conn)
    months = {
        key: {"month": key, "won_value_cents": 0, "won_count": 0}
        for offset in range(-5, 1)
        for key in [month_key(today, offset)]
    }
    for column in board["columns"]:
        if column["stage"] != "won":
            continue
        for deal in column["deals"]:
            month = months.get(deal["actual_close_date"][:7])
            if month is not None:
                month["won_value_cents"] += deal["value_cents"]
                month["won_count"] += 1
    current = months[month_key(today)]
    for month in months.values():
        month["won_value_cents"] = aggregate_cents(month["won_value_cents"])
    records = [
        activity_service.event(row)
        for row in conn.execute(activity_service.projection).mappings()
    ]
    follow_ups = sorted(
        (
            {**event, "overdue": event["follow_up_date"] < today.isoformat()}
            for event in records
            if event["follow_up_date"] and not event["completed_at"]
        ),
        key=lambda event: (event["follow_up_date"], event["id"]),
    )
    recent = activity_service.newest(
        [*records, *deal_service.history(conn, select(deals.c.id))]
    )
    return {
        "today": today.isoformat(),
        "metrics": {
            "open_value_cents": board["totals"]["value_cents"],
            "expected_revenue_cents": board["totals"]["expected_revenue_cents"],
            "won_this_month_cents": current["won_value_cents"],
            "won_this_month_count": current["won_count"],
        },
        "months": list(months.values()),
        "pipeline": [
            {key: value for key, value in column.items() if key != "deals"}
            for column in board["columns"]
            if column["stage"] not in deal_service.CLOSED
        ],
        "follow_ups": follow_ups,
        "recent_activity": recent[:recent_limit],
        "recent_total": len(recent),
    }
