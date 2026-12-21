from backend.tests.fixture_app import TEST_HEADERS

SAM = {"Authorization": "Bearer fixture-sam"}


def test_creators_survive_edits_by_another_user(client):
    def create(path, body):
        response = client.post(path, headers=TEST_HEADERS, json=body)
        assert response.status_code == 201
        item = response.json()["item"]
        assert (item["created_by"], item["updated_by"], item["creator_label"]) == (
            "alex",
            "alex",
            "Alex Rivera",
        )
        return item["id"]

    organization = create("/api/organizations", {"name": "Buyer"})
    contact = create("/api/contacts", {"name": "Contact"})
    deal = create(
        "/api/deals",
        {
            "name": "Deal",
            "organization_id": organization,
            "main_contact_id": contact,
            "value_cents": 9_007_199_254_740_991,
            "expected_close_date": "2026-12-10",
        },
    )
    activity = create(
        "/api/activities",
        {
            "type": "note",
            "description": "Call back",
            "deal_id": deal,
            "follow_up_date": "2026-12-15",
        },
    )
    for resource, id, patch in (
        ("organizations", organization, {"name": "Updated buyer"}),
        ("contacts", contact, {"name": "Updated contact"}),
        ("deals", deal, {"name": "Updated deal"}),
        ("activities", activity, {"completed": True}),
        ("activities", activity, {"completed": False}),
    ):
        response = client.patch(f"/api/{resource}/{id}", headers=SAM, json=patch)
        assert response.status_code == 200
        item = response.json()["item"]
        assert (item["created_by"], item["updated_by"], item["creator_label"]) == (
            "alex",
            "sam",
            "Alex Rivera",
        )
    revision = client.get("/api/pipeline").json()["revision"]
    moved = client.post(
        f"/api/deals/{deal}/move",
        headers=TEST_HEADERS,
        json={
            "stage": "won",
            "insertion_index": 0,
            "expected_revision": revision,
        },
    )
    assert moved.status_code == 200
    assert client.get(f"/api/deals/{deal}").json()["item"]["updated_by"] == "alex"
    assert client.get(f"/api/contacts/{contact}").json()["item"]["updated_by"] == "alex"


def test_sample_attribution_and_reject_spoofing(client):
    item = client.get("/api/organizations").json()["items"][0]
    assert item["creator_label"] == "Sample data"
    path = f"/api/organizations/{item['id']}"
    assert client.patch(path, json={"updated_by": "sam"}).status_code == 422
    item = client.patch(path, headers=SAM, json={"name": "Updated seed"}).json()["item"]
    assert (item["created_by"], item["updated_by"], item["creator_label"]) == (
        "sample-data",
        "sam",
        "Sample data",
    )
