"""API обращений: очередь, жизненный цикл звонка, история заявок.

Заявка живёт в таблице calls; состояние описывает цикл
queued -> active -> done | transferred.
"""
import json
import time
import uuid

from flask import jsonify, request

from ..db import get_db
from . import api_bp, body
from .errors import ApiError, NotFoundError
from .bootstrap import _history_row  # единый формат истории для SPA

PRIORITIES = {"high", "middle", "low"}
DIRECTIONS = {"in", "out"}
RESULTS = {"resolved", "escalated", "missed"}


def _now_ms():
    return int(time.time() * 1000)


def _get_call_or_404(call_id):
    row = get_db().execute(
        "SELECT * FROM calls WHERE id = ?", (call_id,)
    ).fetchone()
    if row is None:
        raise NotFoundError(f"обращение {call_id} не найдено")
    return row


def _kb_links(call_id):
    rows = get_db().execute(
        "SELECT article_id FROM call_kb WHERE call_id = ?", (call_id,)
    ).fetchall()
    return [r["article_id"] for r in rows]


@api_bp.get("/calls")
def list_calls():
    """Очередь и активные обращения (по умолчанию state=queued)."""
    state = request.args.get("state", "queued")
    rows = get_db().execute(
        "SELECT * FROM calls WHERE state = ? ORDER BY queued_at", (state,)
    ).fetchall()
    return jsonify([dict(r) for r in rows])


@api_bp.post("/calls")
def create_call():
    """Новое обращение в очереди (входящий симуляции или исходящий набор)."""
    data = body()
    phone = str(data.get("phone", "")).strip()
    employee_id = data.get("employeeId")
    if not phone and not employee_id:
        raise ApiError("указания абонента: phone или employeeId обязательны")
    direction = data.get("direction", "in")
    if direction not in DIRECTIONS:
        raise ApiError(f"direction должен быть одним из {sorted(DIRECTIONS)}")
    priority = data.get("priority", "middle")
    if priority not in PRIORITIES:
        raise ApiError(f"priority должен быть одним из {sorted(PRIORITIES)}")

    call_id = str(data.get("id") or f"c-{uuid.uuid4().hex[:10]}")
    db = get_db()
    if db.execute("SELECT 1 FROM calls WHERE id = ?", (call_id,)).fetchone():
        raise ApiError(f"обращение {call_id} уже существует", status=409)
    if employee_id and not db.execute(
        "SELECT 1 FROM employees WHERE id = ?", (employee_id,)
    ).fetchone():
        employee_id = None  # внешний абонент — не ошибка, просто нет карточки

    db.execute(
        "INSERT INTO calls (id, employee_id, workplace_id, phone, direction,"
        " priority, state, reason, category, channel, attempts, queued_at, request_id)"
        " VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?, ?, ?)",
        (call_id, employee_id, data.get("workplaceId"), phone, direction,
         priority, str(data.get("reason", "")), str(data.get("category", "")),
         str(data.get("channel", "Телефония")),
         int(data.get("attempts", 1) or 1), data.get("waitingSince") or _now_ms(),
         data.get("requestId")),
    )
    db.commit()
    return jsonify({"id": call_id, "state": "queued"}), 201


@api_bp.post("/calls/<call_id>/start")
def start_call(call_id):
    """Подключение к звонку: queued -> active, фиксируется начало разговора."""
    data = body()
    row = _get_call_or_404(call_id)
    if row["state"] != "queued":
        raise ApiError(
            f"нельзя подключить обращение в состоянии {row['state']}", status=409
        )
    db = get_db()
    db.execute(
        "UPDATE calls SET state = 'active', started_at = ?, reason = COALESCE(?, reason)"
        " WHERE id = ?",
        (data.get("startedAt") or _now_ms(), data.get("reason"), call_id),
    )
    db.commit()
    return jsonify({"id": call_id, "state": "active"})


@api_bp.post("/calls/<call_id>/finish")
def finish_call(call_id):
    """Завершение звонка: заявка закрывается с результатом и комментарием."""
    data = body()
    row = _get_call_or_404(call_id)
    if row["state"] != "active":
        raise ApiError("завершать можно только активный звонок", status=409)
    result = data.get("result")
    if result not in RESULTS:
        raise ApiError(f"result должен быть одним из {sorted(RESULTS)}")

    db = get_db()
    finished_at = data.get("finishedAt") or _now_ms()
    duration = data.get("duration")
    if duration is None and row["started_at"]:
        duration = max(0, (finished_at - row["started_at"]) // 1000)

    # Номер заявки: принимаем из интерфейса (он считает следующую выдачу),
    # при генерации на сервере используется тот же формат Л1-N.
    ticket = str(data.get("ticket") or f"Л1-{finished_at % 100000000}")

    db.execute(
        "UPDATE calls SET state = 'done', finished_at = ?, duration = ?,"
        " result = ?, operator = ?, notes = ?, ticket = ?,"
        " itilium_status = COALESCE(?, 'created')"
        " WHERE id = ?",
        (finished_at, duration, result, str(data.get("operator", "")),
         str(data.get("notes", "")), ticket, data.get("itiliumStatus"),
         call_id),
    )
    _save_kb_links(db, call_id, data.get("kbUsed") or [])
    db.commit()
    fresh = _get_call_or_404(call_id)
    return jsonify(_history_row(fresh, _kb_links(call_id)))


@api_bp.post("/calls/<call_id>/transfer")
def transfer_call(call_id):
    """Перевод на вторую линию: заявка уходит с пометкой эскалации."""
    data = body()
    row = _get_call_or_404(call_id)
    if row["state"] not in {"queued", "active"}:
        raise ApiError("переводить можно непринятый или активный звонок", status=409)
    transfer_to = str(data.get("transferTo", "")).strip()
    if not transfer_to:
        raise ApiError("не указано подразделение второй линии")

    db = get_db()
    finished_at = data.get("finishedAt") or _now_ms()
    duration = data.get("duration")
    if duration is None and row["started_at"]:
        duration = max(0, (finished_at - row["started_at"]) // 1000)

    db.execute(
        "UPDATE calls SET state = 'transferred', finished_at = ?, duration = ?,"
        " result = 'escalated', operator = ?, notes = ?, transfer_to = ?,"
        " ticket = COALESCE(?, ticket), itilium_status = 'transferred'"
        " WHERE id = ?",
        (finished_at, duration, str(data.get("operator", "")),
         str(data.get("notes", "")), transfer_to, data.get("ticket"), call_id),
    )
    _save_kb_links(db, call_id, data.get("kbUsed") or [])
    db.commit()
    fresh = _get_call_or_404(call_id)
    return jsonify(_history_row(fresh, _kb_links(call_id)))


@api_bp.get("/history")
def history():
    """Закрытые и переведённые обращения (история заявок)."""
    rows = get_db().execute(
        "SELECT * FROM calls WHERE state IN ('done','transferred')"
        " ORDER BY COALESCE(started_at, queued_at) DESC"
    ).fetchall()
    links = {}
    for r in get_db().execute("SELECT call_id, article_id FROM call_kb"):
        links.setdefault(r["call_id"], []).append(r["article_id"])
    return jsonify([_history_row(r, links.get(r["id"], [])) for r in rows])


def _save_kb_links(db, call_id, article_ids):
    """Сохраняет статьи БЗ, использованные в обращении; неизвестные — мимо."""
    if not isinstance(article_ids, list):
        raise ApiError("kbUsed должен быть списком id статей")
    known = {r["id"] for r in db.execute("SELECT id FROM articles")}
    for article_id in article_ids:
        if article_id in known:
            db.execute(
                "INSERT OR IGNORE INTO call_kb (call_id, article_id)"
                " VALUES (?, ?)",
                (call_id, article_id),
            )
