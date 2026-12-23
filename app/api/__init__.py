"""REST API системы. Единый blueprint /api и общие обработчики ошибок."""
from flask import Blueprint, jsonify, request

from .errors import ApiError

api_bp = Blueprint("api", __name__, url_prefix="/api")


@api_bp.errorhandler(ApiError)
def handle_api_error(err):
    """Единый формат ошибок валидации и 404 для API."""
    return jsonify(error=str(err)), err.status


@api_bp.errorhandler(404)
def handle_not_found(err):
    return jsonify(error="эндпоинт не найден"), 404


def body():
    """Разбирает JSON-тело запроса; пустое тело допустимо ({})."""
    data = request.get_json(silent=True)
    if data is None:
        return {}
    if not isinstance(data, dict):
        raise ApiError("тело запроса должно быть JSON-объектом")
    return data


def register_api(app):
    """Подключает модули API и регистрирует blueprint."""
    from . import bootstrap  # noqa: F401  (регистрирует маршруты на api_bp)
    from . import calls  # noqa: F401
    from . import articles  # noqa: F401
    from . import operators  # noqa: F401
    from . import analytics  # noqa: F401
    from . import requests  # noqa: F401

    app.register_blueprint(api_bp)
