"""GET /api/bootstrap: формат данных для SPA."""

EXPECTED_KEYS = {
    "categories", "employees", "reasons", "articles", "initialQueue",
    "initialHistory", "workplaces", "operators", "analyticsDaily",
    "analyticsHourly", "requests",
}


def test_bootstrap_shape(client):
    resp = client.get("/api/bootstrap")
    assert resp.status_code == 200
    data = resp.get_json()
    assert set(data) == EXPECTED_KEYS
    assert len(data["employees"]) == 12
    assert len(data["initialQueue"]) == 4


def test_bootstrap_employee_camelcase(client):
    emp = client.get("/api/bootstrap").get_json()["employees"][0]
    assert emp["vip"] is True
    assert "lastSeen" in emp
    assert emp["tickets"] and "topic" in emp["tickets"][0]


def test_bootstrap_history_links(client):
    history = client.get("/api/bootstrap").get_json()["initialHistory"]
    with_kb = [h for h in history if h["kbUsed"]]
    assert with_kb, "в истории должны быть обращения со статьями БЗ"


def test_bootstrap_utf8(client):
    resp = client.get("/api/bootstrap")
    assert "Готова".encode("utf-8") in resp.data or \
        "Иркутск".encode("utf-8") in resp.data
