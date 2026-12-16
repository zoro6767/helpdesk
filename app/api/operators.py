"""API смены: операторы, их статусы и журнал событий (панель дежурного)."""
import time

from flask import jsonify

from ..db import get_db
from . import api_bp, body
from .bootstrap import _json_or
from .errors import ApiError, NotFoundError

OPERATOR_STATUSES = {"online", "busy", "pause", "offline"}
PAUSE_KINDS = {"pause"}


def _operator_dict(r):
    return {
        "id": r["id"], "name": r["name"], "line": r["line"],
        "self": bool(r["self"]), "status": r["status"],
        "statusSince": r["status_since"], "statusReason": r["status_reason"],
        "callsToday": r["calls_today"], "rating": r["rating"],
        "ratings": r["ratings"], "current": _json_or(r["current_call"], None),
    }


@api_bp.get("/operators")
def list_operators():
    rows = get_db().execute("SELECT * FROM operators").fetchall()
    return jsonify([_operator_dict(r) for r in rows])


@api_bp.patch("/operators/<operator_id>")
def update_operator(operator_id):
    """Смена статуса оператора (пауза с причиной, возврат на линию)."""
    data = body()
    status = data.get("status")
    if status not in OPERATOR_STATUSES:
        raise ApiError(f"status должен быть одним из {sorted(OPERATOR_STATUSES)}")
    db = get_db()
    cur = db.execute(
        "UPDATE operators SET status = ?, status_since = ?, status_reason = ?"
        " WHERE id = ?",
        (status, data.get("statusSince"),
         str(data.get("statusReason", "")), operator_id),
    )
    db.commit()
    if cur.rowcount == 0:
        raise NotFoundError(f"оператор {operator_id} не найден")
    row = db.execute(
        "SELECT * FROM operators WHERE id = ?", (operator_id,)
    ).fetchone()
    return jsonify(_operator_dict(row))


@api_bp.get("/events")
def list_events():
    rows = get_db().execute(
        "SELECT * FROM events ORDER BY at DESC LIMIT 200").fetchall()
    return jsonify([
        {"id": r["id"], "at": r["at"], "kind": r["kind"],
         "title": r["title"], "note": r["note"]}
        for r in rows
    ])


@api_bp.post("/events")
def add_event():
    """Запись в журнал смены (выход на линию, пауза, завершённый звонок)."""
    data = body()
    title = str(data.get("title", "")).strip()
    if not title:
        raise ApiError("у журнала событий должен быть заголовок title")
    db = get_db()
    cur = db.execute(
        "INSERT INTO events (at, kind, title, note) VALUES (?, ?, ?, ?)",
        (data.get("at") or int(time.time() * 1000),
         str(data.get("kind", "info")), title, str(data.get("note", ""))),
    )
    db.commit()
    return jsonify({"id": cur.lastrowid}), 201
