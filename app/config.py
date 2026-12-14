"""Конфигурация приложения."""
import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Config:
    """Настройки по умолчанию; переопределяются переменными окружения."""

    SECRET_KEY = os.environ.get("HELPDESK_SECRET", "dev-only-change-me")
    # Тестовая БД — файл instance/helpdesk.db, вне Git.
    DB_PATH = os.environ.get("HELPDESK_DB") or os.path.join(
        BASE_DIR, "instance", "helpdesk.db"
    )
    # Тестовые данные для первоначального заполнения БД.
    SEED_PATH = os.path.join(BASE_DIR, "seed", "seed.json")
    JSON_AS_ASCII = False
