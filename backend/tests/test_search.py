def test_search_matches_names_across_record_types(client):
    organization = client.post(
        "/api/organizations", json={"name": "Straße_100%"}
    ).json()["item"]
    contact = client.post(
        "/api/contacts",
        json={
            "name": "STRAẞE_100% Team",
            "organization_id": organization["id"],
        },
    ).json()["item"]
    deal = client.post(
        "/api/deals",
        json={
            "name": "New Straße_100%",
            "organization_id": organization["id"],
            "main_contact_id": contact["id"],
            "expected_close_date": "2026-12-10",
            "value_cents": 100,
        },
    ).json()["item"]
    expected = {
        (resource, record["id"], record["name"])
        for resource, record in (
            ("organizations", organization),
            ("contacts", contact),
            ("deals", deal),
        )
    }
    for query in ("  aSSe_100%  ", "%", "_"):
        response = client.get("/api/search", params={"q": query})
        assert response.status_code == 200
        assert {
            (row["resource"], row["id"], row["name"])
            for row in response.json()["items"]
        } == expected


def test_search_is_name_only_and_empty_queries_have_no_results(client):
    client.post(
        "/api/organizations", json={"name": "Search example", "notes": "hiddenneedle"}
    )
    assert client.get("/api/search?q=hiddenneedle").json() == {"items": []}
    assert client.get("/api/search?q=++").json() == {"items": []}
    assert client.get("/api/search").json() == {"items": []}
