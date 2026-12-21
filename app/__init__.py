"""Р’РµР±-СЃРёСЃС‚РµРјР° В«РўРµС…РЅРёС‡РµСЃРєР°СЏ РїРѕРґРґРµСЂР¶РєР° Р­Рќ+ Р”РёРґР¶РёС‚Р°Р»В» (Р»РёРЅРёСЏ 1).

РџР°РєРµС‚ СЃРµСЂРІРµСЂРЅРѕР№ С‡Р°СЃС‚Рё: С„Р°Р±СЂРёРєР° РїСЂРёР»РѕР¶РµРЅРёР№ Flask, РєРѕРЅС„РёРіСѓСЂР°С†РёСЏ,
РґРѕСЃС‚СѓРї Рє С‚РµСЃС‚РѕРІРѕР№ Р±Р°Р·Рµ РґР°РЅРЅС‹С… Рё REST API.
"""
from flask import Flask, jsonify, send_from_directory

from .config import Config
from .db import close_db, init_db_if_empty


def create_app(config_class=Config):
    """Р¤Р°Р±СЂРёРєР° РїСЂРёР»РѕР¶РµРЅРёСЏ: СЃРѕР·РґР°С‘С‚ Рё РЅР°СЃС‚СЂР°РёРІР°РµС‚ СЌРєР·РµРјРїР»СЏСЂ Flask."""
    app = Flask(__name__, static_folder="../static", static_url_path="")
    app.config.from_object(config_class)
    app.json.ensure_ascii = False  # СЂСѓСЃСЃРєРёРµ С‚РµРєСЃС‚С‹ РІ JSON Р±РµР· \uXXXX

    # РўРµСЃС‚РѕРІР°СЏ Р‘Р”: СЃРѕР·РґР°С‘С‚СЃСЏ РёР· seed РїСЂРё РїРµСЂРІРѕРј Р·Р°РїСѓСЃРєРµ
    init_db_if_empty(app)
    app.teardown_appcontext(close_db)

    from .api import register_api
    register_api(app)

    @app.get("/")
    def index():
        """Р“Р»Р°РІРЅР°СЏ СЃС‚СЂР°РЅРёС†Р° вЂ” РїР°РЅРµР»СЊ helpdesk."""
        return send_from_directory(app.static_folder, "index.html")

    @app.get("/api/health")
    def health():
        """РЎР»СѓР¶РµР±РЅС‹Р№ СЌРЅРґРїРѕРёРЅС‚: РїСЂРѕРІРµСЂРєР°, С‡С‚Рѕ API Р¶РёРІ."""
        return jsonify(status="ok", service="helpdesk-l1", version="1.0.0")

    return app
