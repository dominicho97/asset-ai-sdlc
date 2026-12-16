from sqlalchemy import select

from backend.app.database import stage_events
from backend.app.main import app


def test_deal_blocks_related_deletion_and_cascades_history(client):
    org = client.post("/api/organizations", json={"name": "Independent buyer"}).json()[
        "item"
    ]
    person = client.post("/api/contacts", json={"name": "Independent contact"}).json()[
        "item"
    ]
    deal = client.post(
        "/api/deals",
        json={
            "name": "Linked deal",
            "organization_id": org["id"],
            "main_contact_id": person["id"],
            "value_cents": 100,
            "expected_close_date": "2026-12-10",
        },
    ).json()["item"]
    path = f"/api/deals/{deal['id']}"
    assert client.patch(path, json={"stage": "won"}).status_code == 200
    for resource, item in (("organizations", org), ("contacts", person)):
        related = f"/api/{resource}/{item['id']}"
        response = client.delete(related)
        assert response.status_code == 409
        assert response.json()["error"]["dependencies"] == [
            {"resource": "deals", "id": deal["id"], "name": deal["name"]}
        ]
        assert client.get(related).json()["item"]["deals"] == [
            {"id": deal["id"], "name": deal["name"]}
        ]
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404
    assert (
        client.get(f"/api/contacts/{person['id']}").json()["item"]["status"]
        == "customer"
    )
    with app.state.engine.connect() as conn:
        assert (
            conn.scalar(
                select(stage_events.c.id).where(stage_events.c.deal_id == deal["id"])
            )
            is None
        )
