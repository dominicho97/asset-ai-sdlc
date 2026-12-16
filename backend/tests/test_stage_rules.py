import pytest

DEFAULTS = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}


def deal_payload(client, **changes):
    organization = client.get("/api/organizations").json()["items"][0]
    contact = client.post("/api/contacts", json={"name": "Deal Test Contact"}).json()[
        "item"
    ]
    return {
        "name": "Deal Fixture",
        "organization_id": organization["id"],
        "main_contact_id": contact["id"],
        "value_cents": 10001,
        "expected_close_date": "2026-12-09",
        **changes,
    }


@pytest.mark.parametrize("stage,probability", DEFAULTS.items())
def test_creation_defaults_and_manual_overrides(client, stage, probability):
    payload = deal_payload(client, stage=stage)
    response = client.post("/api/deals", json=payload)
    assert response.status_code == 201, response.text
    deal = response.json()["item"]
    assert deal["probability"] == probability
    assert deal["actual_close_date"] == (
        "2026-12-10" if stage in ("won", "lost") else None
    )
    assert deal["late"] == (stage not in ("won", "lost"))
    path = f"/api/deals/{deal['id']}"
    assert (
        client.patch(path, json={"probability": 42}).json()["item"]["probability"] == 42
    )
    assert client.get(path + "/timeline").json()["items"] == []
    assert (
        client.post("/api/deals", json={**payload, "probability": 33}).json()["item"][
            "probability"
        ]
        == 33
    )
    status = client.get(f"/api/contacts/{payload['main_contact_id']}").json()["item"][
        "status"
    ]
    assert status == ("customer" if stage == "won" else "lead")


def test_transition_precedence_dates_and_replacement_promotion(client):
    payload = deal_payload(client, stage="proposal", probability=65)
    deal = client.post("/api/deals", json=payload).json()["item"]
    path = f"/api/deals/{deal['id']}"
    changed = client.patch(
        path, json={"stage": "negotiation", "probability": 13}
    ).json()["item"]
    assert changed["probability"] == 75
    assert (
        client.patch(path, json={"stage": "negotiation", "probability": 60}).json()[
            "item"
        ]["probability"]
        == 60
    )
    assert len(client.get(path + "/timeline").json()["items"]) == 1
    assert (
        client.patch(path, json={"stage": "won"}).json()["item"]["actual_close_date"]
        == "2026-12-10"
    )
    assert (
        client.patch(path, json={"actual_close_date": "2026-11-15"}).json()["item"][
            "actual_close_date"
        ]
        == "2026-11-15"
    )
    assert (
        client.patch(path, json={"name": "Edited"}).json()["item"]["actual_close_date"]
        == "2026-11-15"
    )
    first = payload["main_contact_id"]
    second = client.post("/api/contacts", json={"name": "Replacement"}).json()["item"][
        "id"
    ]
    client.patch(f"/api/contacts/{first}", json={"status": "qualified"})
    assert client.get(path).status_code == 200
    assert client.get(f"/api/contacts/{first}").json()["item"]["status"] == "qualified"
    client.patch(path, json={"main_contact_id": second})
    assert client.get(f"/api/contacts/{second}").json()["item"]["status"] == "customer"
    assert (
        client.patch(path, json={"stage": "lost"}).json()["item"]["actual_close_date"]
        == "2026-12-10"
    )
    reopened = client.patch(
        path, json={"stage": "new", "actual_close_date": "2026-12-01"}
    ).json()["item"]
    assert (
        reopened["actual_close_date"] is None
        and reopened["expected_close_date"] == payload["expected_close_date"]
    )
    assert client.get(f"/api/contacts/{second}").json()["item"]["status"] == "customer"


@pytest.mark.parametrize(
    "changes",
    [
        {"value_cents": -1},
        {"value_cents": 1.1},
        {"value_cents": True},
        {"probability": 101},
        {"probability": -1},
        {"probability": 1.5},
        {"stage": "unknown"},
        {"organization_id": "missing"},
        {"main_contact_id": "missing"},
        {"main_contact_id": None},
        {"expected_close_date": "wrong"},
    ],
)
def test_deal_validation(client, changes):
    response = client.post("/api/deals", json=deal_payload(client, **changes))
    assert response.status_code == 422
    assert response.json()["error"]["fields"]
