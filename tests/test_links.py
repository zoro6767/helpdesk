"""Тесты связей «звонок ↔ заявка»."""


def test_queue_call_linked_to_request(client):
    queue = client.get("/api/bootstrap").get_json()["initialQueue"]
    linked = {c["id"]: c.get("requestId") for c in queue if c.get("requestId")}
    assert linked.get("c-1001") == "REQ-1031"
    assert linked.get("c-1003") == "REQ-1038"


def test_history_linked_to_request(client):
    history = client.get("/api/bootstrap").get_json()["initialHistory"]
    h903 = next(h for h in history if h["id"] == "h-903")
    assert h903["requestId"] == "REQ-1038"
    assert h903["requestId"] in {r["id"] for r in client.get("/api/requests").get_json()}


def test_history_has_comments(client):
    history = client.get("/api/bootstrap").get_json()["initialHistory"]
    assert any(h["notes"] for h in history), "в истории есть комментарии операторов"


def test_new_call_can_be_linked(client):
    resp = client.post("/api/calls", json={
        "id": "c-link-1", "phone": "+7 900 000-22-33",
        "requestId": "REQ-1031",
    })
    assert resp.status_code == 201
    queue = client.get("/api/bootstrap").get_json()["initialQueue"]
    call = next(c for c in queue if c["id"] == "c-link-1")
    assert call["requestId"] == "REQ-1031"
