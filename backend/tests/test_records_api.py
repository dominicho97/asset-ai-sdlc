def test_organization_crud_search_sort(client):
    created = client.post(
        "/api/organizations",
        json={
            "name": "  Acme test  ",
            "website": "https://example.test",
            "industry": "Robotics",
            "notes": " ",
        },
    )
    assert created.status_code == 201
    item = created.json()["item"]
    assert item["name"] == "Acme test" and item["notes"] is None
    path = f"/api/organizations/{item['id']}"
    assert client.get(path).json()["item"]["website"] == "https://example.test"
    assert (
        client.patch(path, json={"website": None}).json()["item"]["name"] == "Acme test"
    )
    assert client.get("/api/organizations?q=ROBOTICS").json()["total"] == 1
    for direction in ("asc", "desc"):
        rows = client.get(f"/api/organizations?direction={direction}").json()["items"]
        assert [row["name"].lower() for row in rows] == sorted(
            [row["name"].lower() for row in rows], reverse=direction == "desc"
        )
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404
    assert client.delete(path).json()["error"]["code"] == "not_found"


def test_stable_ties_and_literal_search(client):
    items = [
        client.post("/api/organizations", json={"name": "Same %"}).json()["item"]
        for _ in range(3)
    ]
    for direction in ("asc", "desc"):
        rows = client.get(f"/api/organizations?q=%&direction={direction}").json()[
            "items"
        ]
        assert [row["id"] for row in rows] == sorted(item["id"] for item in items)


def test_deal_search_sort_and_required_relationships(client):
    organization = client.post(
        "/api/organizations", json={"name": "Unique Deal Directory"}
    ).json()["item"]
    contact = client.post("/api/contacts", json={"name": "Unique Buyer"}).json()["item"]
    base = {
        "name": "Unique contract",
        "organization_id": organization["id"],
        "main_contact_id": contact["id"],
        "value_cents": 200,
        "expected_close_date": "2026-12-10",
    }
    incomplete = {key: value for key, value in base.items() if key != "main_contact_id"}
    response = client.post("/api/deals", json=incomplete)
    assert response.status_code == 422
    assert "main_contact_id" in response.json()["error"]["fields"]
    items = [
        client.post("/api/deals", json={**base, "value_cents": value}).json()["item"]
        for value in (200, 200, 1000)
    ]
    expected = sorted(item["id"] for item in items[:2])
    for q in ("unique contract", "UNIQUE DEAL DIRECTORY", "unique buyer"):
        result = client.get("/api/deals", params={"q": q, "sort": "value_cents"}).json()
        assert result["total"] == 3
        assert [row["id"] for row in result["items"]] == [*expected, items[2]["id"]]
    result = client.get(
        "/api/deals",
        params={"q": "unique buyer", "sort": "value_cents", "direction": "desc"},
    ).json()
    assert [row["id"] for row in result["items"]] == [items[2]["id"], *expected]
    assert client.get("/api/deals?sort=position").status_code == 422
    assert (
        client.patch("/api/deals/" + items[0]["id"], json={"position": 10}).status_code
        == 422
    )


def test_search_casefolds_unicode_across_record_types(client):
    org = client.post("/api/organizations", json={"name": "Élodie Straße %"}).json()[
        "item"
    ]
    contact = client.post(
        "/api/contacts",
        json={
            "name": "Åsa Buyer",
            "organization_id": org["id"],
        },
    ).json()["item"]
    deal = client.post(
        "/api/deals",
        json={
            "name": "Über contract",
            "organization_id": org["id"],
            "main_contact_id": contact["id"],
            "value_cents": 200,
            "expected_close_date": "2026-12-10",
        },
    ).json()["item"]
    for resource, query, item in (
        ("organizations", "élodie STRASSE %", org),
        ("contacts", "åsa", contact),
        ("contacts", "strasse", contact),
        ("deals", "über", deal),
        ("deals", "ÅSA", deal),
        ("deals", "élodie", deal),
    ):
        response = client.get(f"/api/{resource}", params={"q": query})
        assert [row["id"] for row in response.json()["items"]] == [item["id"]]
