import os

import pytest

from app import create_app
from app.config import Config


@pytest.fixture()
def app(tmp_path):
    class TestConfig(Config):
        TESTING = True
        DB_PATH = str(tmp_path / "test_helpdesk.db")

    return create_app(TestConfig)


@pytest.fixture()
def client(app):
    return app.test_client()
