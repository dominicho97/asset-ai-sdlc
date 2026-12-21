from concurrent.futures import ThreadPoolExecutor

from backend.app.database import deals


def test_insert_reorder_conflict_and_rollback(client):
    def board():
        return client.get("/api/pipeline").json()

    def move(id, stage, index, revision):
        return client.post(
            f"/api/deals/{id}/move",
            json={
                "stage": stage,
                "insertion_index": index,
                "expected_revision": revision,
            },
        )

    with client.app.state.engine.begin() as conn:
        conn.execute(deals.delete())
    org = client.get("/api/organizations").json()["items"][0]
    contact = client.get("/api/contacts").json()["items"][0]
    ids = []
    for name in "ABCD":
        item = client.post(
            "/api/deals",
            json={
                "name": name,
                "organization_id": org["id"],
                "main_contact_id": contact["id"],
                "value_cents": 1,
                "probability": 50,
                "expected_close_date": "2026-12-10",
            },
        ).json()["item"]
        ids.append(item["id"])
    a, b, c, d = ids
    initial = board()
    assert initial["totals"]["expected_revenue_cents"] == 2
    assert move(a, "qualified", 1, initial["revision"]).status_code == 422
    assert board() == initial
    result = move(a, "new", 3, initial["revision"]).json()
    assert [deal["id"] for deal in result["columns"][0]["deals"]] == [b, c, d, a]
    assert result["columns"][0]["deals"][-1]["probability"] == 50
    assert client.get(f"/api/deals/{a}/timeline").json()["items"] == []
    assert move(b, "qualified", 0, initial["revision"]).status_code == 409
    assert board() == result
    for deal, index in [(b, 0), (a, 1), (c, 1), (d, 0)]:
        response = move(deal, "qualified", index, board()["revision"])
        assert response.status_code == 200
        assert len(client.get(f"/api/deals/{deal}/timeline").json()["items"]) == 1
    cards = board()["columns"][1]["deals"]
    assert [card["id"] for card in cards] == [d, b, c, a]
    assert [card["position"] for card in cards] == [0, 1, 2, 3]
    assert all(card["probability"] == 25 for card in cards)
    updated = client.patch(f"/api/deals/{a}", json={"stage": "proposal"}).json()["item"]
    assert updated["position"] == 0
    assert [card["position"] for card in board()["columns"][1]["deals"]] == [0, 1, 2]


def test_failure_after_stage_write_rolls_back_promotion_history_and_revision(
    client, monkeypatch
):
    import pytest

    from backend.app.services import deals as service

    org = client.get("/api/organizations").json()["items"][0]
    person = client.post("/api/contacts", json={"name": "Rollback contact"}).json()[
        "item"
    ]
    deal = client.post(
        "/api/deals",
        json={
            "name": "Rollback deal",
            "value_cents": 1,
            "organization_id": org["id"],
            "main_contact_id": person["id"],
            "expected_close_date": "2026-12-10",
        },
    ).json()["item"]
    initial = client.get("/api/pipeline").json()

    def fail(*_):
        raise RuntimeError("Injected position failure")

    monkeypatch.setattr(service, "set_order", fail)
    with pytest.raises(RuntimeError, match="Injected position failure"):
        client.post(
            "/api/deals/" + deal["id"] + "/move",
            json={
                "stage": "won",
                "insertion_index": 0,
                "expected_revision": initial["revision"],
            },
        )
    assert client.get("/api/pipeline").json() == initial
    assert client.get("/api/deals/" + deal["id"] + "/timeline").json()["items"] == []
    assert (
        client.get("/api/contacts/" + person["id"]).json()["item"]["status"] == "lead"
    )


def test_competing_moves_commit_only_one_board_revision(client):
    board = client.get("/api/pipeline").json()
    cards = board["columns"][0]["deals"]
    assert len(cards) >= 2

    def move(card):
        return client.post(
            f"/api/deals/{card['id']}/move",
            json={
                "stage": "qualified",
                "insertion_index": 0,
                "expected_revision": board["revision"],
            },
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = sorted(pool.map(move, cards[:2]))
    assert statuses == [200, 409]
    assert client.get("/api/pipeline").json()["revision"] == board["revision"] + 1
