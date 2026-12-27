-- Схема тестовой базы данных веб-системы «Техническая поддержка Л1».
-- SQLite. Времена хранятся в unix-mtime (мс), совместимо с Date.now() на фронтенде.

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS call_kb;
DROP TABLE IF EXISTS calls;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS reasons;
DROP TABLE IF EXISTS workplaces;
DROP TABLE IF EXISTS operators;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS analytics_daily;
DROP TABLE IF EXISTS analytics_hourly;

-- Справочник категорий обращений
CREATE TABLE categories (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
);

-- Сотрудники — абоненты линии (в проде: Active Directory + CMDB)
CREATE TABLE employees (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    position   TEXT,
    company    TEXT,
    department TEXT,
    room       TEXT,
    phone      TEXT,
    ext        TEXT,
    email      TEXT,
    pc         TEXT,
    ip         TEXT,
    os         TEXT,
    vpn        TEXT,
    last_seen  TEXT,
    vip        INTEGER NOT NULL DEFAULT 0
);

-- Короткая история тикетов сотрудника (вкладка «История» в карточке)
CREATE TABLE tickets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    date        TEXT,
    number      TEXT,                          -- номер заявки SD…
    topic       TEXT,
    state       TEXT,                          -- closed | open
    operator    TEXT
);

-- Типовые причины обращений для симуляции входящих
CREATE TABLE reasons (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    text     TEXT NOT NULL,
    category TEXT,
    priority TEXT DEFAULT 'middle'
);

-- База знаний Л1
CREATE TABLE articles (
    id       TEXT PRIMARY KEY,
    title    TEXT NOT NULL,
    category TEXT,
    tags     TEXT,            -- JSON-массив строк
    keywords TEXT,
    updated  TEXT,
    views    INTEGER NOT NULL DEFAULT 0,
    summary  TEXT,
    body     TEXT
);

-- Рабочие места (CMDB)
CREATE TABLE workplaces (
    id      TEXT PRIMARY KEY,
    pc      TEXT,
    ip      TEXT,
    os      TEXT,
    room    TEXT,
    company TEXT,
    owner   TEXT
);

-- Обращения (заявки): очередь и история в одной таблице,
-- состояние описывает жизненный цикл queued -> active -> done|transferred
CREATE TABLE calls (
    id            TEXT PRIMARY KEY,
    employee_id   TEXT REFERENCES employees(id),
    workplace_id  TEXT REFERENCES workplaces(id),
    phone         TEXT,
    direction     TEXT NOT NULL DEFAULT 'in',    -- in | out
    priority      TEXT NOT NULL DEFAULT 'middle',-- high | middle | low
    state         TEXT NOT NULL DEFAULT 'queued',-- queued | active | done | transferred
    reason        TEXT,
    category      TEXT,
    channel       TEXT,
    attempts      INTEGER NOT NULL DEFAULT 1,
    queued_at     INTEGER,
    started_at    INTEGER,
    finished_at   INTEGER,
    duration      INTEGER,
    result        TEXT,                          -- resolved | escalated | missed
    operator      TEXT,
    notes         TEXT,
    transfer_to   TEXT,
    ticket        TEXT,                          -- номер заявки в ITSM
    itilium_status TEXT,
    request_id    TEXT REFERENCES requests(id)  -- связанная заявка REQ-…
);

CREATE INDEX idx_calls_state ON calls(state);
CREATE INDEX idx_calls_employee ON calls(employee_id);

-- Обращения в работу (обычные заявки и инциденты) — панель «Обращения».
-- Тип разделяет списки в интерфейсе отдельными строками-блоками.
CREATE TABLE requests (
    id          TEXT PRIMARY KEY,               -- REQ-1043
    type        TEXT NOT NULL,                  -- regular | incident
    title       TEXT NOT NULL,
    description TEXT,
    caller      TEXT,                           -- абонент (пусто у незарегистрированных)
    assignee    TEXT,                           -- исполнитель, NULL — не назначено
    state       TEXT NOT NULL DEFAULT 'new',    -- new | work | done
    overdue     INTEGER NOT NULL DEFAULT 0,
    due_text    TEXT,                           -- текст по SLA из телефонии/ITSM
    created_at  INTEGER
);

CREATE INDEX idx_requests_type ON requests(type);
CREATE INDEX idx_requests_state ON requests(state);

-- Используемые в обращении статьи базы знаний
CREATE TABLE call_kb (
    call_id    TEXT NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
    article_id TEXT NOT NULL REFERENCES articles(id),
    PRIMARY KEY (call_id, article_id)
);

-- Операторы линии (в проде: состояния агентов из ACD телефонии)
CREATE TABLE operators (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    line          TEXT,
    self          INTEGER NOT NULL DEFAULT 0,
    status        TEXT,                          -- online | busy | pause | offline
    status_since  INTEGER,
    status_reason TEXT,
    calls_today   INTEGER NOT NULL DEFAULT 0,
    rating        REAL,
    ratings       INTEGER NOT NULL DEFAULT 0,
    current_call  TEXT                           -- JSON-объект текущего разговора
);

-- Журнал событий смены (панель дежурного)
CREATE TABLE events (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    at    INTEGER NOT NULL,
    kind  TEXT,                                  -- call | pause | online | info
    title TEXT,
    note  TEXT
);

-- Дневная аналитика (панель руководителя)
CREATE TABLE analytics_daily (
    date            INTEGER PRIMARY KEY,         -- полночь, мс
    incoming        INTEGER NOT NULL DEFAULT 0,
    outgoing        INTEGER NOT NULL DEFAULT 0,
    avg_wait_sec    INTEGER,
    avg_talk_in_sec INTEGER,
    avg_talk_out_sec INTEGER,
    abandoned       INTEGER NOT NULL DEFAULT 0,
    sla_pct         INTEGER
);

-- Почасовая аналитика за сегодня
CREATE TABLE analytics_hourly (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    label    TEXT NOT NULL,                      -- "08".."17"
    incoming INTEGER NOT NULL DEFAULT 0,
    outgoing INTEGER NOT NULL DEFAULT 0
);
