import pytest
from sqlalchemy import event
from sqlalchemy.dialects import postgresql


@pytest.fixture
def postgres_statements(client):
    statements = []
    dialect = postgresql.dialect()

    @event.listens_for(client.app.state.engine, "before_execute")
    def collect(conn, statement, multiparams, params, execution_options):
        statements.append(str(statement.compile(dialect=dialect)))

    return statements


def test_activity_patch_locks_only_the_activity_before_editing(
    client, postgres_statements
):
    contact = client.post("/api/contacts", json={"name": "Follow-up contact"}).json()[
        "item"
    ]
    activity = client.post(
        "/api/activities",
        json={
            "contact_id": contact["id"],
            "type": "note",
            "description": "Check availability",
            "follow_up_date": "2026-12-11",
        },
    ).json()["item"]
    assert any(
        sql.endswith("FOR KEY SHARE") and "FROM contacts" in sql
        for sql in postgres_statements
    )

    path = "/api/activities/" + activity["id"]
    postgres_statements.clear()
    assert client.patch(path, json={"follow_up_date": None}).status_code == 200
    assert postgres_statements[0].endswith("FOR UPDATE OF activities")
    assert postgres_statements[1].startswith("UPDATE activities ")
    assert client.patch(path, json={"completed": True}).status_code == 422


def test_parent_deletion_locks_before_counting_linked_records(
    client, postgres_statements
):
    org = client.post("/api/organizations", json={"name": "Buyer"}).json()["item"]
    contact = client.post(
        "/api/contacts", json={"name": "Main contact", "organization_id": org["id"]}
    ).json()["item"]
    assert any(
        sql.endswith("FOR KEY SHARE") and "FROM organizations" in sql
        for sql in postgres_statements
    )

    postgres_statements.clear()
    deal = client.post(
        "/api/deals",
        json={
            "name": "Shared opportunity",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "value_cents": 100,
            "expected_close_date": "2026-12-10",
        },
    ).json()["item"]
    assert all(
        any(
            sql.endswith("FOR KEY SHARE") and f"FROM {table}" in sql
            for sql in postgres_statements
        )
        for table in ("organizations", "contacts")
    )

    for table, parent in (("organizations", org), ("contacts", contact)):
        postgres_statements.clear()
        response = client.delete(f"/api/{table}/{parent['id']}")
        assert response.status_code == 409
        assert postgres_statements[0].endswith(f"FOR UPDATE OF {table}")
        assert {
            "resource": "deals",
            "id": deal["id"],
            "name": deal["name"],
        } in response.json()["error"]["dependencies"]
