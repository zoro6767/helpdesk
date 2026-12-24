"""Тесты обращений: сид, два вида заявок, фильтры (раздел только читается)."""

REQ_KEYS = {"id", "type", "title", "description", "caller", "assignee",
            "state", "overdue", "due"}


def test_requests_seeded(client):
    items = client.get("/api/requests").get_json()
    assert len(items) == 12
    assert all(set(i) == REQ_KEYS for i in items)
    types = {i["type"] for i in items}
    assert types == {"regular", "incident"}


def test_requests_in_bootstrap(client):
    data = client.get("/api/bootstrap").get_json()
    assert "requests" in data and len(data["requests"]) == 12


def test_filter_by_type(client):
    inc = client.get("/api/requests?type=incident").get_json()
    regular = client.get("/api/requests?type=regular").get_json()
    assert len(inc) == 6 and len(regular) == 6
    assert all(i["type"] == "incident" for i in inc)
    assert all(i["type"] == "regular" for i in regular)
    # инциденты — подтверждённые сбои, у всех есть абонент и исполнитель
    assert all(i["caller"] and i["assignee"] for i in inc)


def test_filter_overdue_and_unassigned(client):
    over = client.get("/api/requests?only=over").get_json()
    assert over and all(i["overdue"] for i in over)
    unassigned = client.get("/api/requests?only=unassigned").get_json()
    assert len(unassigned) == 4


def test_requests_readonly(client):
    """Мониторинговый раздел: изменение обращений через API недоступно."""
    assert client.patch("/api/requests/REQ-1043",
                        json={"state": "done"}).status_code == 405


def test_type_validation(client):
    assert client.get("/api/requests?type=magic").status_code == 400
