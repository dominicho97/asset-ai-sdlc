import pytest


@pytest.mark.parametrize("kind", ["note", "call", "email"])
def test_activity_crud_and_follow_up(client, kind):
    contact = client.post("/api/contacts", json={"name": "Activity contact"}).json()[
        "item"
    ]
    body = {
        "contact_id": contact["id"],
        "type": kind,
        "description": "  Discuss renewal  ",
    }
    response = client.post("/api/activities", json=body)
    assert response.status_code == 201
    item = response.json()["item"]
    assert item["description"] == "Discuss renewal"
    path = "/api/activities/" + item["id"]
    assert client.patch(path, json={"completed": True}).status_code == 422
    assert client.patch(path, json={"contact_id": contact["id"]}).status_code == 422
    first = client.patch(
        path,
        json={
            "follow_up_date": "2026-12-09",
            "completed": True,
            "description": "Edited",
        },
    ).json()["item"]
    assert first["completed_at"] == "2026-12-10T12:00:00.000000+00:00"
    assert (
        client.patch(path, json={"completed": True}).json()["item"]["completed_at"]
        == first["completed_at"]
    )
    assert (
        client.patch(path, json={"completed": False}).json()["item"]["completed_at"]
        is None
    )
    assert client.patch(path, json={"completed": True}).status_code == 200
    assert (
        client.patch(path, json={"follow_up_date": None}).json()["item"]["completed_at"]
        is None
    )
    parent = "/api/contacts/" + contact["id"]
    assert (
        client.delete(parent).json()["error"]["dependencies"][0]["anchor"] == "timeline"
    )
    assert client.get(parent + "/timeline").json()["items"][0]["id"] == item["id"]
    assert client.delete(path).status_code == 204
    assert client.delete(parent).status_code == 204


def test_projection_and_stable_order(client):
    org = client.get("/api/organizations").json()["items"][0]
    person = client.post(
        "/api/contacts", json={"name": "Original main contact"}
    ).json()["item"]
    deal = client.post(
        "/api/deals",
        json={
            "name": "Projection fixture",
            "organization_id": org["id"],
            "main_contact_id": person["id"],
            "value_cents": 1,
            "expected_close_date": "2026-12-10",
        },
    ).json()["item"]
    direct = client.post("/api/contacts", json={"name": "New main contact"}).json()[
        "item"
    ]
    deal_path = "/api/deals/" + deal["id"]
    assert client.patch(deal_path, json={"stage": "negotiation"}).status_code == 200
    for _ in range(2):
        response = client.post(
            "/api/activities",
            json={"deal_id": deal["id"], "type": "note", "description": "Same time"},
        )
        assert response.status_code == 201
    events = client.get(deal_path + "/timeline").json()["items"]
    stage = next(event for event in events if event["kind"] == "stage")
    assert [event["id"] for event in events] == sorted(
        (event["id"] for event in events), reverse=True
    )
    assert (
        client.patch(
            "/api/activities/" + stage["id"], json={"description": "Change history"}
        ).status_code
        == 404
    )
    assert (
        client.patch(deal_path, json={"main_contact_id": direct["id"]}).status_code
        == 200
    )
    timeline = lambda id: client.get("/api/contacts/" + id + "/timeline").json()[
        "items"
    ]
    assert timeline(direct["id"]) == events
    assert not {event["id"] for event in events} & {
        event["id"] for event in timeline(deal["main_contact_id"])
    }
    assert client.delete(deal_path).status_code == 204
    assert timeline(direct["id"]) == []
    for event in events:
        assert client.delete("/api/activities/" + event["id"]).status_code == 404
