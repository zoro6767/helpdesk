# Архитектура системы

## 1. Контекст системы (C4, уровень 1)

```mermaid
flowchart LR
    OP[Оператор Л1] -->|звонки, заявки| SYS
    DUTY[Дежурный смены] -->|контроль очереди| SYS
    MGR[Руководитель] -->|аналитика| SYS
    SYS[Веб-система «Техподдержка Л1»]
    SYS -.->|перспектива| TELE[Телефония ACD/CTI]
    SYS -.->|перспектива| AD[Active Directory / CMDB]
    SYS -.->|перспектива| ITSM[ITSM-система]
```

Система автономна: все данные хранятся в собственной базе. Пунктиром показаны
интеграции, заложенные архитектурой на будущее (телефония, каталоги, ITSM).

## 2. Контейнеры (C4, уровень 2)

```mermaid
flowchart TB
    subgraph Browser[Браузер: HTML/CSS/JS SPA]
        UI[Интерфейс: панели оператора, дежурного, руководителя]
        BOOT[boot.js — загрузчик данных]
        APIJS[api.js — клиент REST API]
    end
    subgraph Server[Сервер: Python + Flask]
        STATIC[Раздача статики static/]
        REST[REST API /api/*]
        DBAPI[Слой доступа к БД app/db.py]
    end
    DB[(SQLite: helpdesk.db<br/>тестовая БД с сидом)]
    UI --> BOOT -->|GET /api/bootstrap| REST
    UI --> APIJS -->|POST/PATCH /api/calls, /api/articles| REST
    STATIC --> UI
    REST --> DBAPI --> DB
```

Ключевые решения:

| Решение | Обоснование |
|---|---|
| Flask (Python) | минимальный фреймворк, достаточно для REST + статики, изучается в курсе |
| SQLite | файловая тестовая БД без инсталляции сервера; схема совместима с PostgreSQL |
| Единый `GET /api/bootstrap` | интерфейс получает весь срез данных одним запросом — быстрый старт SPA |
| Резервный режим на `data.js` | интерфейс работает и без сервера (демо с экзамена, офлайн) |
| Fire-and-forget отправка событий | UI не ждёт ответа БД; ошибки сети не блокируют приём звонка |

## 3. Компоненты сервера (C4, уровень 3)

```mermaid
flowchart TB
    RUN[run.py — точка входа: init БД + запуск] --> FACT[app/__init__.py create_app]
    FACT --> BP1[/api/blueprints/]
    BP1 --> BOOT[/api/bootstrap — срез данных для SPA/]
    BP1 --> CALLS[/api/calls — очередь, жизненный цикл обращения/]
    BP1 --> HIST[/api/history — закрытые заявки/]
    BP1 --> ART[/api/articles — база знаний/]
    BP1 --> OPS[/api/operators — смена и статусы/]
    BP1 --> ANA[/api/analytics — метрики руководителя/]
    CALLS --> DBM[db.py: соединение, транзакции]
    BOOT --> DBM
    HIST --> DBM
    ART --> DBM
    OPS --> DBM
    ANA --> DBM
    DBM --> SQLITE[(SQLite)]
    SEED[seed.py + seed/seed.json] --> SQLITE
```

## 4. Жизненный цикл обращения (заявки)

```mermaid
stateDiagram-v2
    [*] --> queued: входящий/исходящий звонок
    queued --> active: Подключиться
    queued --> transferred: Перевести (до ответа)
    active --> done: Решено / Пропущен
    active --> transferred: Эскалация на Л2
    done --> [*]: заявка в истории
    transferred --> [*]: заявка передана Л2
```

Каждый переход фиксируется в БД: `queued_at`, `started_at`, `finished_at`,
`duration`, `result`, `operator`, номер заявки `ticket`.

## 5. Обработка ошибок и безопасность

- API возвращает `{"error": "..."}` с кодом 400/404; фронтенд деградирует
  молча (fire-and-forget), демо-режим сохраняется.
- Валидация входных данных на сервере: неизвестные поля отбрасываются,
  строки нормализуются, неизвестный `employee_id` не приводит к 500.
- Данные синтетические; реальные ПДн в репозиторий не коммитятся.
- SQLite-файл не попадает в Git (`.gitignore`) и пересоздаётся командой
  `python run.py --reset-db`.
