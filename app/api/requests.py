"""API обращений в работу: инциденты и незарегистрированные.

Списки разделяются по типу (type): interface выводит их отдельными
блоками; фильтры — по исполнителю и просрочке.
"""
from flask import jsonify, request

from ..db import get_db
from . import api_bp, body
from .errors import ApiError, NotFoundError

TYPES = {"incident", "unregistered"}
STATES = {"new", "work", "done"}


def _request_dict(r):
    return {
        "id": r["id"], "type": r["type"], "title": r["title"],
        "description": r["description"], "caller": r["caller"],
        "assignee": r["assignee"], "state": r["state"],
        "overdue": bool(r["overdue"]), "due": r["due_text"],
    }


def _get_or_404(request_id):
    row = get_db().execute(
        "SELECT * FROM requests WHERE id = ?", (request_id,)
    ).fetchone()
    if row is None:
        raise NotFoundError(f"обращение {request_id} не найдено")
    return row


@api_bp.get("/requests")
def list_requests():
    """Список обращений; параметры: type, only=over|unassigned."""
    req_type = request.args.get("type", "")
    only = request.args.get("only", "")

    sql, where, params = "SELECT * FROM requests", [], []
    if req_type:
        if req_type not in TYPES:
            raise ApiError(f"type должен быть одним из {sorted(TYPES)}")
        where.append("type = ?")
        params.append(req_type)
    if only == "over":
        where.append("overdue = 1 AND state != 'done'")
    elif only == "unassigned":
        where.append("assignee IS NULL AND state != 'done'")
    elif only:
        raise ApiError("only должен быть одним из ['over', 'unassigned']")
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY overdue DESC, id DESC"

    rows = get_db().execute(sql, params).fetchall()
    return jsonify([_request_dict(r) for r in rows])


@api_bp.patch("/requests/<request_id>")
def update_request(request_id):
    """Назначение исполнителя и/или смена состояния обращения."""
    data = body()
    _get_or_404(request_id)

    sets, params = [], []
    if "assignee" in data:
        assignee = data["assignee"]
        if assignee is not None and not str(assignee).strip():
            raise ApiError("assignee — строка с ФИО или null")
        sets.append("assignee = ?")
        params.append(str(assignee).strip() if assignee else None)
    if "state" in data:
        if data["state"] not in STATES:
            raise ApiError(f"state должен быть одним из {sorted(STATES)}")
        sets.append("state = ?")
        params.append(data["state"])
        if data["state"] == "done":
            sets.append("overdue = 0")
    if not sets:
        raise ApiError("не указано ни одно поле для обновления")

    db = get_db()
    db.execute(
        f"UPDATE requests SET {', '.join(sets)} WHERE id = ?",
        (*params, request_id),
    )
    db.commit()
    return jsonify(_request_dict(_get_or_404(request_id)))
