def test_late_due_today_and_follow_up_order(client):
    person = client.post("/api/contacts", json={"name": "Date fixture"}).json()["item"]
    org = client.get("/api/organizations").json()["items"][0]
    for stage, day, late in (("new", 9, True), ("new", 10, False), ("won", 9, False)):
        item = client.post(
            "/api/deals",
            json={
                "stage": stage,
                "name": "Date",
                "value_cents": 0,
                "expected_close_date": f"2026-12-{day:02d}",
                "organization_id": org["id"],
                "main_contact_id": person["id"],
            },
        ).json()["item"]
        assert item["late"] is late
    ids = []
    for day in (11, 9, 10, 9):
        item = client.post(
            "/api/activities",
            json={
                "contact_id": person["id"],
                "type": "note",
                "description": "Date",
                "follow_up_date": f"2026-12-{day:02d}",
                "occurred_at": "2026-12-10T00:15:00+02:00",
            },
        ).json()["item"]
        assert item["occurred_at"] == "2026-12-09T22:15:00.000000+00:00"
        ids.append(item["id"])

    def follow_ups():
        return [
            (item["id"], item["overdue"])
            for item in client.get("/api/dashboard").json()["follow_ups"]
            if item["id"] in ids
        ]

    assert follow_ups() == [(id, True) for id in sorted([ids[1], ids[3]])] + [
        (ids[2], False),
        (ids[0], False),
    ]
    assert (
        client.patch("/api/activities/" + ids[1], json={"completed": True}).status_code
        == 200
    )
    assert follow_ups() == [(ids[3], True), (ids[2], False), (ids[0], False)]
