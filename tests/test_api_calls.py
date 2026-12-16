"""Тесты API обращений: создание, жизненный цикл, валидация, история."""


def _make_call(client, **overrides):
    payload = {
        "id": "c-test-1",
        "phone": "+7 900 000-00-00",
        "priority": "high",
        "reason": "Не работает принтер",
        "category": "Принтеры и оргтехника",
    }
    payload.update(overrides)
    return client.post("/api/calls", json=payload)


def test_create_call_appears_in_queue(client):
    resp = _make_call(client)
    assert resp.status_code == 201
    listing = client.get("/api/calls").get_json()
    assert any(c["id"] == "c-test-1" for c in listing)


def test_create_call_requires_abonent(client):
    resp = client.post("/api/calls", json={"priority": "high"})
    assert resp.status_code == 400
    assert "error" in resp.get_json()


def test_create_call_validates_enum(client):
    resp = _make_call(client, id="c-bad", priority="urgent")
    assert resp.status_code == 400


def test_unknown_employee_becomes_external(client):
    resp = client.post("/api/calls", json={
        "id": "c-ext", "phone": "+7 999 111-22-33", "employeeId": "нет-такого",
    })
    assert resp.status_code == 201


def test_full_lifecycle(client):
    assert _make_call(client, id="c-life").status_code == 201
    started = client.post("/api/calls/c-life/start",
                          json={"reason": "Принтер не печатает"})
    assert started.status_code == 200
    assert started.get_json()["state"] == "active"

    finished = client.post("/api/calls/c-life/finish", json={
        "result": "resolved", "operator": "А. Соколова",
        "notes": "Перезапулил очередь печати", "duration": 120,
        "kbUsed": ["kb-vpn-809", "нет-такой-статьи"],
        "ticket": "Л1-TEST1",
    })
    assert finished.status_code == 200
    record = finished.get_json()
    assert record["result"] == "resolved"
    assert record["kbUsed"] == ["kb-vpn-809"]  # неизвестная статья отсеяна
    assert record["ticket"] == "Л1-TEST1"

    history = client.get("/api/history").get_json()
    assert any(h["id"] == "c-life" for h in history)


def test_finish_without_start_rejected(client):
    _make_call(client, id="c-nostart")
    resp = client.post("/api/calls/c-nostart/finish", json={"result": "resolved"})
    assert resp.status_code == 409


def test_finish_validates_result(client):
    _make_call(client, id="c-badres")
    client.post("/api/calls/c-badres/start", json={})
    resp = client.post("/api/calls/c-badres/finish", json={"result": "closed"})
    assert resp.status_code == 400


def test_transfer(client):
    _make_call(client, id="c-tr")
    client.post("/api/calls/c-tr/start", json={})
    resp = client.post("/api/calls/c-tr/transfer", json={
        "transferTo": "Л2 · Сеть и VPN", "operator": "А. Соколова",
        "notes": "Нужен сетевой инженер", "duration": 90,
    })
    assert resp.status_code == 200
    assert resp.get_json()["result"] == "escalated"
    assert resp.get_json()["state"] == "transferred"


def test_missing_call_404(client):
    resp = client.post("/api/calls/c-nekvo/finish", json={"result": "resolved"})
    assert resp.status_code == 404
