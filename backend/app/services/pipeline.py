from sqlalchemy import select

from backend.app.contracts import aggregate_cents
from backend.app.database import deals, settings
from backend.app.errors import Problem
from backend.app.services import deals as service


def money_totals(cards, *, include_expected=True):
    weighted = (
        sum(card["value_cents"] * card["probability"] for card in cards)
        if include_expected
        else 0
    )
    return {
        "value_cents": aggregate_cents(sum(card["value_cents"] for card in cards)),
        "expected_revenue_cents": aggregate_cents((weighted + 50) // 100),
    }


def board(conn):
    revision = conn.scalar(
        select(settings.c.value)
        .where(settings.c.key == "revision")
        .with_for_update(read=True)
    )
    grouped = {stage: [] for stage in service.DEFAULTS}
    for row in conn.execute(
        service.projection.order_by(deals.c.position, deals.c.id)
    ).mappings():
        grouped[row["stage"]].append(service.summarize(row))
    columns = [
        {
            "stage": stage,
            "count": len(cards),
            "deals": cards,
            **money_totals(cards, include_expected=stage not in service.CLOSED),
        }
        for stage, cards in grouped.items()
    ]
    open_cards = [
        card
        for stage, cards in grouped.items()
        if stage not in service.CLOSED
        for card in cards
    ]
    return {
        "revision": revision,
        "totals": money_totals(open_cards),
        "columns": columns,
    }


def move(conn, id, stage, index, revision, *, actor):
    service.increment_revision(conn, revision)
    current = service.get(conn, id)
    source = current["stage"]
    target_ids = service.ordered_ids(conn, stage, exclude=id)
    if index > len(target_ids):
        raise Problem(
            422,
            "validation",
            "Choose a position in the target column",
            {"insertion_index": "Position is outside the column"},
        )
    target_ids.insert(index, id)
    service.save(conn, {"stage": stage}, current, position=index, actor=actor)
    if stage != source:
        service.set_order(conn, service.ordered_ids(conn, source))
    service.set_order(conn, target_ids)
    return board(conn)
