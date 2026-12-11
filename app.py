"""Веб-система «Техническая поддержка ЭН+ Диджитал» — серверная часть.

Минимальное приложение: раздаёт фронтенд из static/ и служебные JSON-эндпоинты.
"""
from flask import Flask, send_from_directory

app = Flask(__name__, static_folder="static", static_url_path="")


@app.get("/")
def index():
    """Главная страница — панель helpdesk."""
    return send_from_directory(app.static_folder, "index.html")


if __name__ == "__main__":
    app.run(debug=True, port=8000)
