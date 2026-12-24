"""API обращений в работу: отслеживание обычных заявок и инцидентов.

Раздел мониторинговый: списки только читаются, статусы ведёт ITSM-система.
Виды заявок (type): incident — инцидент (сбой), regular — обычная заявка.
"""
from flask import jsonify, request

from ..db import get_db
from . import api_bp
from .errors import ApiError

TYPES = {"regular", "incident"}


def _request_dict(r):
    return {
        "id": r["id"], "type": r["type"], "title": r["title"],
        "description": r["description"], "caller": r["caller"],
        "assignee": r["assignee"], "state": r["state"],
        "overdue": bool(r["overdue"]), "due": r["due_text"],
    }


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
