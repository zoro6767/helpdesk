"""Фронтенд раздаётся сервером и загружается целиком."""


def test_static_assets_served(client):
    for path in ("/css/styles.css", "/js/app.js", "/js/data.js",
                 "/js/api.js", "/js/boot.js"):
        resp = client.get(path)
        assert resp.status_code == 200, path


def test_index_loads_boot_first(client):
    html = client.get("/").data.decode("utf-8")
    assert "js/api.js" in html
    assert "js/boot.js" in html
    assert html.index("js/api.js") < html.index("js/boot.js")
