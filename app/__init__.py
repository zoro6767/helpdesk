"""Веб-система «Техническая поддержка ЭН+ Диджитал» (линия 1).

Пакет серверной части: фабрика приложений Flask, конфигурация,
доступ к тестовой базе данных и REST API.
"""
from flask import Flask, jsonify, send_from_directory

from .config import Config
from .db import close_db, init_db_if_empty


def create_app(config_class=Config):
    """Фабрика приложения: создаёт и настраивает экземпляр Flask."""
    app = Flask(__name__, static_folder="../static", static_url_path="")
    app.config.from_object(config_class)
    app.json.ensure_ascii = False  # русские тексты в JSON без \uXXXX

    # Тестовая БД: создаётся из seed при первом запуске
    init_db_if_empty(app)
    app.teardown_appcontext(close_db)

    from .api import register_api
    register_api(app)

    @app.get("/")
    def index():
        """Главная страница — панель helpdesk."""
        return send_from_directory(app.static_folder, "index.html")

    @app.get("/api/health")
    def health():
        """Служебный эндпоинт: проверка, что API жив."""
        return jsonify(status="ok", service="helpdesk-l1", version="1.3.0")

    return app
