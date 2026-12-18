"""Точка входа веб-системы «Техническая поддержка ЭН+ Диджитал» (линия 1).

Запуск:
    python run.py                 — сервер на http://localhost:8000
    python run.py --reset-db      — пересоздать тестовую БД из seed.json
    python run.py --port 8080     — другой порт

При первом запуске тестовая база SQLite создаётся автоматически
из seed/seed.json (синтетические данные).
"""
import argparse
import os

from app import create_app
from app.db import init_db
from app.config import Config


def main():
    parser = argparse.ArgumentParser(description="Сервер helpdesk Л1")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--debug", action="store_true")
    parser.add_argument(
        "--reset-db", action="store_true",
        help="пересоздать тестовую базу данных из seed.json",
    )
    args = parser.parse_args()

    if args.reset_db:
        init_db(Config.DB_PATH, Config.SEED_PATH)
        print("Тестовая БД пересоздана:", Config.DB_PATH)
    elif not os.path.exists(Config.DB_PATH):
        print("Тестовая БД ещё не создана — будет заполнена из seed.json")

    app = create_app()
    print(f"Панель доступна на http://{args.host}:{args.port}/")
    app.run(host=args.host, port=args.port, debug=args.debug)


if __name__ == "__main__":
    main()
