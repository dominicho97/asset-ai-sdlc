from sqlalchemy import literal, select, union_all

from backend.app.database import contacts, deals, matches_text, organizations


def search(conn, query):
    folded = query.strip().casefold()
    if not folded:
        return []
    records = union_all(
        *(
            select(table.c.id, table.c.name, literal(table.name).label("resource"))
            for table in (organizations, contacts, deals)
        )
    )
    return sorted(
        (
            dict(row)
            for row in conn.execute(records).mappings()
            if matches_text(row, folded, ("name",))
        ),
        key=lambda row: (row["name"].casefold(), row["resource"], row["id"]),
    )
