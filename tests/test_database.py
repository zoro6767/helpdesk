"""Проверка схемы тестовой БД и заполнения из seed.json."""
from app.db import connect


def _count(conn, sql):
    return conn.execute(sql).fetchone()[0]


def test_schema_created(app):
    conn = connect(app.config["DB_PATH"])
    tables = {r[0] for r in conn.execute(
        "SELECT name FROM sqlite_master WHERE type = 'table'")}
    assert {
        "categories", "employees", "tickets", "reasons", "articles",
        "workplaces", "calls", "call_kb", "operators", "events",
        "analytics_daily", "analytics_hourly",
    } <= tables
    conn.close()


def test_seed_loaded(app):
    conn = connect(app.config["DB_PATH"])
    assert _count(conn, "SELECT COUNT(*) FROM employees") == 12
    assert _count(conn, "SELECT COUNT(*) FROM articles") == 10
    assert _count(conn, "SELECT COUNT(*) FROM operators") == 8
    assert _count(conn, "SELECT COUNT(*) FROM calls WHERE state='queued'") == 4
    done = _count(
        conn, "SELECT COUNT(*) FROM calls WHERE state IN ('done','transferred')"
    )
    assert done == 8
    conn.close()


def test_seed_kb_links(app):
    """Хотя бы у одного закрытого обращения есть связанные статьи БЗ."""
    conn = connect(app.config["DB_PATH"])
    assert _count(conn, "SELECT COUNT(*) FROM call_kb") > 0
    conn.close()
