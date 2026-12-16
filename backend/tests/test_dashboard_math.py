def test_dashboard_money_rounds_once_and_groups_current_wins(client, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TEST_TODAY", "2027-01-10")
    for deal in client.get("/api/deals").json()["items"]:
        assert client.delete("/api/deals/" + deal["id"]).status_code == 204
    org = client.get("/api/organizations").json()["items"][0]
    contact = client.get("/api/contacts").json()["items"][0]

    def create(stage, value, probability, date=None):
        response = client.post(
            "/api/deals",
            json={
                "name": stage,
                "organization_id": org["id"],
                "main_contact_id": contact["id"],
                "stage": stage,
                "value_cents": value,
                "probability": probability,
                "actual_close_date": date,
                "expected_close_date": "2027-01-10",
            },
        )
        assert response.status_code == 201
        return response.json()["item"]

    create("new", 10001, 10)
    create("qualified", 20000, 25)
    create("proposal", 1, 50)
    create("proposal", 1, 50)
    old_win = create("won", 30000, 40, "2026-12-11")
    create("won", 40000, 5)
    create("lost", 90000, 100)
    dashboard = client.get("/api/dashboard").json()
    assert dashboard["metrics"] == {
        "open_value_cents": 30003,
        "expected_revenue_cents": 6001,
        "won_this_month_count": 1,
        "won_this_month_cents": 40000,
    }
    assert [row["month"] for row in dashboard["months"]] == [
        "2026-08",
        "2026-09",
        "2026-10",
        "2026-11",
        "2026-12",
        "2027-01",
    ]
    assert [row["won_value_cents"] for row in dashboard["months"]] == [
        0,
        0,
        0,
        0,
        30000,
        40000,
    ]
    assert [row["won_count"] for row in dashboard["months"]] == [0, 0, 0, 0, 1, 1]
    assert [row["stage"] for row in dashboard["pipeline"]] == [
        "new",
        "qualified",
        "proposal",
        "negotiation",
    ]
    assert (
        client.patch("/api/deals/" + old_win["id"], json={"stage": "new"}).status_code
        == 200
    )
    updated = client.get("/api/dashboard?recent_limit=100").json()
    assert updated["months"][-2]["won_count"] == 0
    assert updated["metrics"]["expected_revenue_cents"] == 9001
    assert (
        len({event["id"] for event in updated["recent_activity"]})
        == updated["recent_total"]
    )
    assert [event["id"] for event in dashboard["recent_activity"]] == [
        event["id"] for event in updated["recent_activity"] if event["kind"] != "stage"
    ][:10]

    max_cents = 9_007_199_254_740_991
    for stage in ("new", "won"):
        create(stage, max_cents, 100)
        create(stage, 2, 100)
    board = client.get("/api/pipeline").json()
    dashboard = client.get("/api/dashboard").json()
    assert board["columns"][0]["expected_revenue_cents"] == str(max_cents + 2 + 4000)
    assert board["totals"]["expected_revenue_cents"] == str(max_cents + 2 + 9001)
    assert dashboard["metrics"]["open_value_cents"] == board["totals"]["value_cents"]
    assert dashboard["metrics"]["won_this_month_cents"] == str(max_cents + 2 + 40000)
    assert (
        dashboard["months"][-1]["won_value_cents"]
        == dashboard["metrics"]["won_this_month_cents"]
    )
