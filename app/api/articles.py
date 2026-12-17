"""API базы знаний: поиск статей и счётчик просмотров."""
from flask import jsonify, request

from ..db import get_db
from . import api_bp
from .bootstrap import _json_or
from .errors import NotFoundError

SEARCH_LIMIT = 50


def _article_dict(r):
    return {
        "id": r["id"], "title": r["title"], "category": r["category"],
        "tags": _json_or(r["tags"], []), "keywords": r["keywords"],
        "updated": r["updated"], "views": r["views"],
        "summary": r["summary"], "body": r["body"],
    }


@api_bp.get("/articles")
def list_articles():
    """Список статей с поиском (q) и фильтром по категории (category).

    Поиск — подстрока по названию, тегам, ключевым словам и тексту:
    для учебного проекта этого достаточно, в проде тут полнотекстовый индекс.
    """
    query = request.args.get("q", "").strip().lower()
    category = request.args.get("category", "").strip()

    sql = "SELECT * FROM articles"
    where, params = [], []
    if category and category != "Все":
        where.append("category = ?")
        params.append(category)
    if query:
        where.append(
            "(lower(title) LIKE ? OR lower(tags) LIKE ?"
            " OR lower(keywords) LIKE ? OR lower(body) LIKE ?)")
        params += [f"%{query}%"] * 4
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY views DESC LIMIT ?"
    params.append(SEARCH_LIMIT)

    rows = get_db().execute(sql, params).fetchall()
    return jsonify([_article_dict(r) for r in rows])


@api_bp.get("/articles/<article_id>")
def get_article(article_id):
    row = get_db().execute(
        "SELECT * FROM articles WHERE id = ?", (article_id,)
    ).fetchone()
    if row is None:
        raise NotFoundError(f"статья {article_id} не найдена")
    return jsonify(_article_dict(row))


@api_bp.post("/articles/<article_id>/view")
def view_article(article_id):
    """Открытие статьи: инкремент счётчика просмотров."""
    db = get_db()
    cur = db.execute(
        "UPDATE articles SET views = views + 1 WHERE id = ?", (article_id,)
    )
    db.commit()
    if cur.rowcount == 0:
        raise NotFoundError(f"статья {article_id} не найдена")
    views = db.execute(
        "SELECT views FROM articles WHERE id = ?", (article_id,)
    ).fetchone()["views"]
    return jsonify({"id": article_id, "views": views})
