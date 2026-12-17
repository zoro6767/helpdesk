"""API аналитики для панели руководителя.

Метрики считаются по дневной агрегатной таблице analytics_daily
(в проде — из CDR/BI), почасовая динамика — по analytics_hourly.
"""
import time

from flask import jsonify, request

from ..db import get_db
from . import api_bp
from .errors import ApiError

PERIODS = {"today": 1, "week": 7, "month": 30}


@api_bp.get("/analytics/summary")
def summary():
    """Сводка за период: звонки, ожидание, длительность, SLA, рейтинг."""
    period = request.args.get("period", "today")
    if period not in PERIODS:
        raise ApiError(f"period должен быть одним из {sorted(PERIODS)}")

    day_ms = 86_400_000
    today = int(time.time() * 1000) // day_ms * day_ms
    since = today - (PERIODS[period] - 1) * day_ms

    db = get_db()
    days = db.execute(
        "SELECT * FROM analytics_daily WHERE date >= ? ORDER BY date", (since,)
    ).fetchall()

    incoming = sum(d["incoming"] for d in days)
    outgoing = sum(d["outgoing"] for d in days)
    abandoned = sum(d["abandoned"] for d in days)
    count = len(days) or 1

    def avg(field):
        values = [d[field] for d in days if d[field] is not None]
        return round(sum(values) / len(values)) if values else None

    # Средневзвешенная оценка операторов по числу оценок
    op = db.execute(
        "SELECT SUM(rating * ratings) AS num, SUM(ratings) AS den"
        " FROM operators WHERE rating IS NOT NULL AND ratings > 0"
    ).fetchone()
    avg_rating = round(op["num"] / op["den"], 2) if op and op["den"] else None

    sla_values = [d["sla_pct"] for d in days if d["sla_pct"] is not None]
    return jsonify({
        "period": period,
        "days": len(days),
        "incoming": incoming,
        "outgoing": outgoing,
        "abandoned": abandoned,
        "avgWaitSec": avg("avg_wait_sec"),
        "avgTalkInSec": avg("avg_talk_in_sec"),
        "avgTalkOutSec": avg("avg_talk_out_sec"),
        "slaPct": round(sum(sla_values) / len(sla_values)) if sla_values else None,
        "avgRating": avg_rating,
    })


@api_bp.get("/analytics/series")
def series():
    """График динамики: по часам за сегодня или по дням за 7/30 дней."""
    period = request.args.get("period", "today")
    if period not in PERIODS:
        raise ApiError(f"period должен быть одним из {sorted(PERIODS)}")
    db = get_db()
    if period == "today":
        rows = db.execute(
            "SELECT label, incoming, outgoing FROM analytics_hourly"
            " ORDER BY label").fetchall()
        return jsonify([
            {"label": r["label"], "incoming": r["incoming"],
             "outgoing": r["outgoing"]} for r in rows
        ])
    day_ms = 86_400_000
    today = int(time.time() * 1000) // day_ms * day_ms
    since = today - (PERIODS[period] - 1) * day_ms
    rows = db.execute(
        "SELECT date, incoming, outgoing FROM analytics_daily WHERE date >= ?"
        " ORDER BY date", (since,)).fetchall()
    return jsonify([
        {"date": r["date"], "incoming": r["incoming"], "outgoing": r["outgoing"]}
        for r in rows
    ])
