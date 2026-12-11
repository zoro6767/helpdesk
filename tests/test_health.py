"""Смоук-тесты: приложение поднимается и отвечает."""


def test_health(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.get_json()
    assert body["status"] == "ok"
    assert body["service"] == "helpdesk-l1"


def test_index_served(client):
    resp = client.get("/")
    assert resp.status_code == 200
    assert b"<!DOCTYPE html>" in resp.data
    assert "Техническая поддержка".encode("utf-8") in resp.data
