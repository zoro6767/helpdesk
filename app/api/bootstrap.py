"""GET /api/bootstrap — один срез всех данных, нужных интерфейсу.

Фронтенд при старте получает структуры ровно в том формате, который
использует локальный демо-файл static/js/data.js:employees/articles — с
ключами camelCase, как в исходном SPA.
"""
import json

from ..db import get_db
from . import api_bp


def _json_or(value, default):
    if not value:
        return default
    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return default


def _queue_row(r):
    return {
        "id": r["id"],
        "employeeId": r["employee_id"],
        "phone": r["phone"],
        "reason": r["reason"],
        "category": r["category"],
        "priority": r["priority"],
        "channel": r["channel"],
        "waitingSince": r["queued_at"],
        "attempts": r["attempts"],
        "requestId": r["request_id"],
    }


def _history_row(r, kb_used):
    return {
        "id": r["id"],
        "state": r["state"],
        "employeeId": r["employee_id"],
        "phone": r["phone"],
        "reason": r["reason"],
        "category": r["category"],
        "result": r["result"],
        "startedAt": r["started_at"] or r["queued_at"],
        "duration": r["duration"],
        "operator": r["operator"],
        "notes": r["notes"],
        "kbUsed": kb_used,
        "ticket": r["ticket"],
        "itiliumStatus": r["itilium_status"],
        "requestId": r["request_id"],
    }


@api_bp.get("/bootstrap")
def bootstrap():
    db = get_db()

    categories = [r["name"] for r in db.execute(
        "SELECT name FROM categories ORDER BY id")]

    employees = []
    for r in db.execute("SELECT * FROM employees"):
        employees.append({
            "id": r["id"], "name": r["name"], "position": r["position"],
            "company": r["company"], "department": r["department"],
            "room": r["room"], "phone": r["phone"], "ext": r["ext"],
            "email": r["email"], "pc": r["pc"], "ip": r["ip"], "os": r["os"],
            "vpn": r["vpn"], "lastSeen": r["last_seen"],
            "vip": bool(r["vip"]),
            "tickets": [
                {"date": t["date"], "number": t["number"], "topic": t["topic"],
                 "state": t["state"], "operator": t["operator"]}
                for t in db.execute(
                    "SELECT date, number, topic, state, operator FROM tickets"
                    " WHERE employee_id = ? ORDER BY id", (r["id"],))
            ],
        })

    reasons = [
        {"text": r["text"], "category": r["category"], "priority": r["priority"]}
        for r in db.execute("SELECT * FROM reasons ORDER BY id")
    ]

    articles = [
        {"id": r["id"], "title": r["title"], "category": r["category"],
         "tags": _json_or(r["tags"], []), "keywords": r["keywords"],
         "updated": r["updated"], "views": r["views"],
         "summary": r["summary"], "body": r["body"]}
        for r in db.execute("SELECT * FROM articles")
    ]

    queue = [
        _queue_row(r) for r in db.execute(
            "SELECT * FROM calls WHERE state = 'queued' ORDER BY queued_at")
    ]

    kb_by_call = {}
    for r in db.execute("SELECT call_id, article_id FROM call_kb"):
        kb_by_call.setdefault(r["call_id"], []).append(r["article_id"])

    history = [
        _history_row(r, kb_by_call.get(r["id"], []))
        for r in db.execute(
            "SELECT * FROM calls WHERE state IN ('done','transferred')"
            " ORDER BY COALESCE(started_at, queued_at) DESC")
    ]

    workplaces = [
        {"id": r["id"], "pc": r["pc"], "ip": r["ip"], "os": r["os"],
         "room": r["room"], "company": r["company"], "owner": r["owner"]}
        for r in db.execute("SELECT * FROM workplaces")
    ]

    operators = [
        {"id": r["id"], "name": r["name"], "line": r["line"],
         "self": bool(r["self"]), "status": r["status"],
         "statusSince": r["status_since"], "statusReason": r["status_reason"],
         "callsToday": r["calls_today"], "rating": r["rating"],
         "ratings": r["ratings"],
         "current": _json_or(r["current_call"], None)}
        for r in db.execute("SELECT * FROM operators")
    ]

    analytics_daily = [
        {"date": r["date"], "incoming": r["incoming"], "outgoing": r["outgoing"],
         "avgWaitSec": r["avg_wait_sec"], "avgTalkInSec": r["avg_talk_in_sec"],
         "avgTalkOutSec": r["avg_talk_out_sec"], "abandoned": r["abandoned"],
         "slaPct": r["sla_pct"]}
        for r in db.execute("SELECT * FROM analytics_daily ORDER BY date")
    ]

    analytics_hourly = [
        {"label": r["label"], "incoming": r["incoming"], "outgoing": r["outgoing"]}
        for r in db.execute("SELECT * FROM analytics_hourly ORDER BY id")
    ]

    requests = [
        {"id": r["id"], "type": r["type"], "title": r["title"],
         "description": r["description"], "caller": r["caller"],
         "assignee": r["assignee"], "state": r["state"],
         "overdue": bool(r["overdue"]), "due": r["due_text"]}
        for r in db.execute(
            "SELECT * FROM requests ORDER BY overdue DESC, id DESC")
    ]

    return {
        "categories": categories,
        "employees": employees,
        "reasons": reasons,
        "articles": articles,
        "initialQueue": queue,
        "initialHistory": history,
        "workplaces": workplaces,
        "operators": operators,
        "analyticsDaily": analytics_daily,
        "analyticsHourly": analytics_hourly,
        "requests": requests,
    }
