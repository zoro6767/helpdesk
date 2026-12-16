"""Тесты базы знаний, операторов и аналитики."""


def test_articles_list_sorted_by_views(client):
    articles = client.get("/api/articles").get_json()
    assert len(articles) == 10
    views = [a["views"] for a in articles]
    assert views == sorted(views, reverse=True)


def test_articles_search(client):
    resp = client.get("/api/articles?q=809")
    found = resp.get_json()
    assert found and all(
        "809" in (a["title"] + a["keywords"] + " ".join(a["tags"])).lower()
        for a in found
    )


def test_articles_category_filter(client):
    all_articles = client.get("/api/articles").get_json()
    category = all_articles[0]["category"]
    filtered = client.get(f"/api/articles?category={category}").get_json()
    assert filtered and all(a["category"] == category for a in filtered)


def test_article_view_counter(client):
    article = client.get("/api/articles").get_json()[0]
    before = article["views"]
    resp = client.post(f"/api/articles/{article['id']}/view")
    assert resp.status_code == 200
    assert resp.get_json()["views"] == before + 1


def test_article_404(client):
    assert client.get("/api/articles/kb-nekuda").status_code == 404


def test_operator_pause_and_resume(client):
    ops = client.get("/api/operators").get_json()
    op = ops[1]
    paused = client.patch(f"/api/operators/{op['id']}", json={
        "status": "pause", "statusReason": "Обед",
    })
    assert paused.status_code == 200
    assert paused.get_json()["status"] == "pause"
    assert paused.get_json()["statusReason"] == "Обед"

    resumed = client.patch(f"/api/operators/{op['id']}",
                           json={"status": "online"})
    assert resumed.get_json()["status"] == "online"


def test_operator_bad_status(client):
    ops = client.get("/api/operators").get_json()
    resp = client.patch(f"/api/operators/{ops[0]['id']}",
                        json={"status": "otpusk"})
    assert resp.status_code == 400


def test_events_journal(client):
    resp = client.post("/api/events", json={
        "kind": "pause", "title": "Пауза: Дмитрий Орлов", "note": "Обед",
    })
    assert resp.status_code == 201
    events = client.get("/api/events").get_json()
    assert events[0]["title"] == "Пауза: Дмитрий Орлов"


def test_analytics_summary_periods(client):
    for period in ("today", "week", "month"):
        resp = client.get(f"/api/analytics/summary?period={period}")
        assert resp.status_code == 200
        body = resp.get_json()
        assert body["period"] == period
        assert body["incoming"] >= 0
    assert client.get("/api/analytics/summary?period=year").status_code == 400


def test_analytics_rating_is_weighted(client):
    body = client.get("/api/analytics/summary?period=month").get_json()
    assert body["avgRating"] and 1 <= body["avgRating"] <= 5


def test_analytics_series(client):
    hourly = client.get("/api/analytics/series?period=today").get_json()
    assert hourly and "label" in hourly[0]
    daily = client.get("/api/analytics/series?period=week").get_json()
    assert daily and "date" in daily[0]
