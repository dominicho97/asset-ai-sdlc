import pytest


@pytest.mark.parametrize("body", [{"name": " "}, {"name": None}, {"name": "Acme", "website": "ftp://example.test"}, {"name": "Acme", "website": "https://"}, {"name": "Acme", "unknown": 1}])
def test_organization_validation(client, body):
    response = client.post("/api/organizations", json=body)
    assert response.status_code == 422
    assert response.json()["error"]["fields"]
    assert response.json()["error"]["dependencies"] == []


def test_patch_null_required_and_invalid_sort(client):
    item = client.get("/api/organizations").json()["items"][0]
    assert client.patch(f'/api/organizations/{item["id"]}', json={"name": None}).status_code == 422
    assert client.get("/api/organizations?sort=bogus").status_code == 422
    assert client.get("/api/organizations?direction=sideways").status_code == 422
