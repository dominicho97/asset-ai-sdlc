def test_organization_crud_search_sort(client):
    created = client.post("/api/organizations", json={"name": "  Acme test  ", "website": "https://example.test", "industry": "Robotics", "notes": " "})
    assert created.status_code == 201
    item = created.json()["item"]
    assert item["name"] == "Acme test" and item["notes"] is None
    path = f'/api/organizations/{item["id"]}'
    assert client.get(path).json()["item"]["website"] == "https://example.test"
    assert client.patch(path, json={"website": None}).json()["item"]["name"] == "Acme test"
    assert client.get("/api/organizations?q=ROBOTICS").json()["total"] == 1
    for direction in ("asc", "desc"):
        rows = client.get(f"/api/organizations?direction={direction}").json()["items"]
        assert [row["name"].lower() for row in rows] == sorted([row["name"].lower() for row in rows], reverse=direction == "desc")
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404
    assert client.delete(path).json()["error"]["code"] == "not_found"


def test_stable_ties_and_literal_search(client):
    items = [client.post("/api/organizations", json={"name": "Same %"}).json()["item"] for _ in range(3)]
    for direction in ("asc", "desc"):
        rows = client.get(f"/api/organizations?q=%&direction={direction}").json()["items"]
        assert [row["id"] for row in rows] == sorted(item["id"] for item in items)
