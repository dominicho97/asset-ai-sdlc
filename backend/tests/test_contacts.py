import pytest


def test_standalone_linked_contact_and_filters(client):
    org = client.post(
        "/api/organizations", json={"name": "Relationship Fixture"}
    ).json()["item"]
    standalone = client.post(
        "/api/contacts",
        json={
            "name": "  Standalone Test  ",
            "phone": "+32 (0)2 555 1234",
            "email": " ",
        },
    )
    assert standalone.status_code == 201
    person = standalone.json()["item"]
    assert person["name"] == "Standalone Test" and person["status"] == "lead"
    assert person["organization_id"] is None and person["email"] is None
    assert person["phone"] == "+32 (0)2 555 1234"
    linked = client.post(
        "/api/contacts",
        json={
            "name": "Linked Test",
            "organization_id": org["id"],
            "status": "qualified",
        },
    ).json()["item"]
    assert linked["organization_name"] == org["name"]
    assert client.get("/api/contacts?q=RELATIONSHIP&status=qualified").json()[
        "items"
    ] == [linked]
    assert (
        client.get("/api/contacts?q=RELATIONSHIP&status=customer").json()["total"] == 0
    )
    for direction in ("asc", "desc"):
        rows = client.get(f"/api/contacts?sort=name&direction={direction}").json()[
            "items"
        ]
        assert [row["name"].lower() for row in rows] == sorted(
            [row["name"].lower() for row in rows], reverse=direction == "desc"
        )
    path = f"/api/contacts/{linked['id']}"
    assert (
        client.patch(path, json={"organization_id": None, "status": "customer"}).json()[
            "item"
        ]["organization_id"]
        is None
    )
    assert client.get(path).json()["item"]["status"] == "customer"
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404


@pytest.mark.parametrize(
    "body",
    [
        {"name": " "},
        {"name": "Valid", "email": "wrong"},
        {"name": "Valid", "email": "a@-.com"},
        {"name": "Valid", "organization_id": "missing"},
        {"name": "Valid", "status": "wrong"},
    ],
)
def test_contact_validation(client, body):
    response = client.post("/api/contacts", json=body)
    assert response.status_code == 422
    assert response.json()["error"]["fields"]


def test_organization_dependency_block_is_informative_and_atomic(client):
    org = client.post("/api/organizations", json={"name": "Blocked"}).json()["item"]
    contact = client.post(
        "/api/contacts", json={"name": "Blocker", "organization_id": org["id"]}
    ).json()["item"]
    path = f"/api/organizations/{org['id']}"
    response = client.delete(path)
    assert response.status_code == 409
    assert response.json()["error"]["dependencies"] == [
        {"resource": "contacts", "id": contact["id"], "name": "Blocker"}
    ]
    assert client.get(path).json()["item"]["contacts"] == [
        {"id": contact["id"], "name": "Blocker"}
    ]
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 200
    client.delete(f"/api/contacts/{contact['id']}")
    assert client.delete(path).status_code == 204
