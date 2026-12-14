"""Доступ к тестовой базе данных SQLite.

Слой намеренно тонкий: sqlite3 без ORM — схема простая, а код остаётся
понятным и без магических абстракций.
"""
import os
import sqlite3

from flask import current_app, g

SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")


def connect(path):
    """Открывает соединение с базой по пути (файл создаётся при необходимости)."""
    parent = os.path.dirname(path)
    if parent:
        os.makedirs(parent, exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def get_db():
    """Соединение в рамках запроса (паттерн Flask application factory)."""
    if "db" not in g:
        g.db = connect(current_app.config["DB_PATH"])
    return g.db


def close_db(exc=None):
    """Закрывает соединение после запроса (teardown)."""
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db(path, seed_path):
    """Создаёт базу с нуля: схема + заполнение тестовыми данными."""
    from .seed import seed_database

    if os.path.exists(path):
        os.remove(path)
    conn = connect(path)
    with open(SCHEMA_PATH, encoding="utf-8") as fh:
        conn.executescript(fh.read())
    conn.commit()
    seed_database(conn, seed_path)
    conn.close()


def init_db_if_empty(app):
    """Инициализирует тестовую БД при первом запуске сервера."""
    path = app.config["DB_PATH"]
    if os.path.exists(path):
        return False
    init_db(path, app.config["SEED_PATH"])
    return True
