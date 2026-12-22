"""Тесты обращений: сид, разделение типов, назначение и закрытие."""

REQ_KEYS = {"id", "type", "title", "description", "caller", "assignee",
            "state", "overdue", "due"}


def _patch(client, rid, payload):
    return client.patch(f"/api/requests/{rid}", json=payload)


def test_requests_seeded(client):
    items = client.get("/api/requests").get_json()
    assert len(items) == 12
    assert all(set(i) == REQ_KEYS for i in items)
    types = {i["type"] for i in items}
    assert types == {"incident", "unregistered"}


def test_requests_in_bootstrap(client):
    data = client.get("/api/bootstrap").get_json()
    assert "requests" in data and len(data["requests"]) == 12


def test_filter_by_type(client):
    inc = client.get("/api/requests?type=incident").get_json()
    unreg = client.get("/api/requests?type=unregistered").get_json()
    assert all(i["type"] == "incident" for i in inc)
    assert all(i["type"] == "unregistered" for i in unreg)
    # незарегистрированные — без абонента и исполнителя
    assert all(i["assignee"] is None for i in unreg)


def test_filter_overdue_and_unassigned(client):
    over = client.get("/api/requests?only=over").get_json()
    assert over and all(i["overdue"] for i in over)
    unassigned = client.get("/api/requests?only=unassigned").get_json()
    assert len(unassigned) == 4


def test_assign_and_close(client):
    assigned = _patch(client, "REQ-1043", {"assignee": "А. Соколова",
                                           "state": "work"})
    assert assigned.status_code == 200
    body = assigned.get_json()
    assert body["assignee"] == "А. Соколова" and body["state"] == "work"

    closed = _patch(client, "REQ-1043", {"state": "done"})
    assert closed.get_json()["state"] == "done"
    assert closed.get_json()["overdue"] is False


def test_validation(client):
    assert _patch(client, "REQ-1043", {"state": "archived"}).status_code == 400
    assert _patch(client, "REQ-1043", {}).status_code == 400
    assert _patch(client, "REQ-9999", {"state": "work"}).status_code == 404
    assert client.get("/api/requests?type=magic").status_code == 400
