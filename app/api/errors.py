"""Ошибки API со своим HTTP-статусом."""


class ApiError(Exception):
    """Ошибка запроса к API (400 по умолчанию)."""

    status = 400

    def __init__(self, message, status=None):
        super().__init__(message)
        if status is not None:
            self.status = status


class NotFoundError(ApiError):
    """Объект не найден (404)."""

    def __init__(self, message="объект не найден"):
        super().__init__(message, status=404)
