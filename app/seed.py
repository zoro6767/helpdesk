"""Заполнение тестовой базы данных из seed/seed.json.

seed.json — синтетические демо-данные, выгруженные из фронтенда скриптом
scripts/export_seed.js. Реальные персональные данные не используются.
"""
import json
import os


def _article_row(a):
    return (
        a["id"], a["title"], a.get("category", ""),
        json.dumps(a.get("tags", []), ensure_ascii=False),
        a.get("keywords", ""), a.get("updated", ""), a.get("views", 0),
        a.get("summary", ""), a.get("body", ""),
    )


def _employee_rows(e):
    yield (
        e["id"], e["name"], e.get("position", ""), e.get("company", ""),
        e.get("department", ""), e.get("room", ""), e.get("phone", ""),
        e.get("ext", ""), e.get("email", ""), e.get("pc", ""), e.get("ip", ""),
        e.get("os", ""), e.get("vpn", ""), e.get("lastSeen", ""),
        1 if e.get("vip") else 0,
    )
    for t in e.get("tickets", []):
        yield ("TICKET", e["id"], t.get("date", ""), t.get("number", ""),
               t.get("topic", ""), t.get("state", ""), t.get("operator", ""))


def seed_database(conn, seed_path=None):
    """Загружает seed.json в таблицы. Возвращает сводку по разделам."""
    if seed_path is None:
        raise ValueError("seed_path обязателен без контекста приложения")
    with open(seed_path, encoding="utf-8") as fh:
        data = json.load(fh)

    cur = conn.cursor()

    cur.executemany(
        "INSERT INTO categories (name) VALUES (?)",
        [(name,) for name in data.get("categories", [])],
    )

    employees = []
    tickets = []
    for row_set in (_employee_rows(e) for e in data.get("employees", [])):
        for row in row_set:
            if row and row[0] == "TICKET":
                tickets.append(row[1:])
            else:
                employees.append(row)
    cur.executemany(
        "INSERT INTO employees (id, name, position, company, department, room,"
        " phone, ext, email, pc, ip, os, vpn, last_seen, vip)"
        " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        employees,
    )
    cur.executemany(
        "INSERT INTO tickets (employee_id, date, number, topic, state, operator)"
        " VALUES (?,?,?,?,?,?)",
        tickets,
    )

    cur.executemany(
        "INSERT INTO reasons (text, category, priority) VALUES (?,?,?)",
        [(r.get("text", ""), r.get("category", ""), r.get("priority", "middle"))
         for r in data.get("reasons", [])],
    )

    cur.executemany(
        "INSERT INTO articles (id, title, category, tags, keywords, updated,"
        " views, summary, body) VALUES (?,?,?,?,?,?,?,?,?)",
        [_article_row(a) for a in data.get("articles", [])],
    )

    cur.executemany(
        "INSERT INTO workplaces (id, pc, ip, os, room, company, owner)"
        " VALUES (?,?,?,?,?,?,?)",
        [(w["id"], w.get("pc", ""), w.get("ip", ""), w.get("os", ""),
          w.get("room", ""), w.get("company", ""), w.get("owner", ""))
         for w in data.get("workplaces", [])],
    )

    # Обращения в работу: инциденты и обычные заявки.
    # Заполняются до calls: на requests ссылается calls.request_id.
    cur.executemany(
        "INSERT INTO requests (id, type, title, description, caller,"
        " assignee, state, overdue, due_text) VALUES (?,?,?,?,?,?,?,?,?)",
        [(r["id"], r.get("type", "incident"), r.get("title", ""),
          r.get("description", ""), r.get("caller"), r.get("assignee"),
          r.get("state", "new"), 1 if r.get("overdue") else 0,
          r.get("due", ""))
         for r in data.get("requests", [])],
    )

    # Очередь: ещё не обработанные обращения
    queue = data.get("initialQueue", [])
    cur.executemany(
        "INSERT INTO calls (id, employee_id, phone, direction, priority, state,"
        " reason, category, channel, attempts, queued_at, request_id)"
        " VALUES (?, ?, ?, 'in', ?, 'queued', ?, ?, ?, ?, ?, ?)",
        [(c["id"], c.get("employeeId"), c.get("phone", ""),
          c.get("priority", "middle"), c.get("reason", ""),
          c.get("category", ""), c.get("channel", "Телефония"),
          c.get("attempts", 1), c.get("waitingSince"), c.get("requestId"))
         for c in queue],
    )

    # История: завершённые и переведённые обращения
    history = data.get("initialHistory", [])
    hist_rows, kb_rows = [], []
    for h in history:
        started = h.get("startedAt", 0)
        duration = h.get("duration", 0)
        result = h.get("result", "resolved")
        state = "transferred" if result == "escalated" else "done"
        hist_rows.append((
            h["id"], h.get("employeeId"), h.get("phone", ""), "in",
            "middle", state, h.get("reason", ""), h.get("category", ""),
            started, started + duration * 1000, duration, result,
            h.get("operator", ""), h.get("notes", ""), h.get("ticket", ""),
            h.get("itiliumStatus", ""), h.get("requestId"),
        ))
        for article_id in h.get("kbUsed", []):
            kb_rows.append((h["id"], article_id))
    cur.executemany(
        "INSERT INTO calls (id, employee_id, phone, direction, priority, state,"
        " reason, category, queued_at, finished_at, duration, result, operator,"
        " notes, ticket, itilium_status, request_id)"
        " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        hist_rows,
    )
    cur.executemany(
        "INSERT INTO call_kb (call_id, article_id) VALUES (?,?)", kb_rows
    )

    cur.executemany(
        "INSERT INTO operators (id, name, line, self, status, status_since,"
        " status_reason, calls_today, rating, ratings, current_call)"
        " VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        [(o["id"], o["name"], o.get("line", ""), 1 if o.get("self") else 0,
          o.get("status", "offline"), o.get("statusSince"),
          o.get("statusReason", ""), o.get("callsToday", 0),
          o.get("rating"), o.get("ratings", 0),
          json.dumps(o["current"], ensure_ascii=False) if o.get("current") else None)
         for o in data.get("operators", [])],
    )

    cur.executemany(
        "INSERT INTO analytics_daily (date, incoming, outgoing, avg_wait_sec,"
        " avg_talk_in_sec, avg_talk_out_sec, abandoned, sla_pct)"
        " VALUES (?,?,?,?,?,?,?,?)",
        [(d["date"], d.get("incoming", 0), d.get("outgoing", 0),
          d.get("avgWaitSec"), d.get("avgTalkInSec"), d.get("avgTalkOutSec"),
          d.get("abandoned", 0), d.get("slaPct"))
         for d in data.get("analyticsDaily", [])],
    )

    cur.executemany(
        "INSERT INTO analytics_hourly (label, incoming, outgoing) VALUES (?,?,?)",
        [(x["label"], x.get("incoming", 0), x.get("outgoing", 0))
         for x in data.get("analyticsHourly", [])],
    )

    conn.commit()
    return {
        "employees": len(employees),
        "tickets": len(tickets),
        "articles": len(data.get("articles", [])),
        "queue": len(queue),
        "history": len(history),
        "operators": len(data.get("operators", [])),
        "requests": len(data.get("requests", [])),
    }
