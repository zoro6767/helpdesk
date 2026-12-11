# Sequence-диаграммы

## Обработка входящего звонка (сценарий «Решено»)

```mermaid
sequenceDiagram
    actor OP as Оператор
    participant UI as SPA (app.js)
    participant API as Flask API
    participant DB as SQLite

    Note over UI: симуляция/телефония генерирует звонок
    UI->>API: POST /api/calls {id, phone, priority}
    API->>DB: INSERT calls (state=queued)
    DB-->>API: ok
    API-->>UI: 201 {call}
    OP->>UI: Подключиться
    UI->>API: POST /api/calls/{id}/start {topic}
    API->>DB: UPDATE state=active, started_at
    Note over UI: разговор: заметки, поиск в БЗ
    OP->>UI: Открыть статью
    UI->>API: POST /api/articles/{aid}/view
    API->>DB: UPDATE articles.views +1
    OP->>UI: Завершить (Решено, комментарий)
    UI->>API: POST /api/calls/{id}/finish {result, notes, kb_used}
    API->>DB: UPDATE state=done, ticket=Л1-№…, INSERT call_kb
    API-->>UI: 200 {record}
    UI->>OP: заявка в истории, счётчики смены обновлены
```

## Перевод на вторую линию (эскалация)

```mermaid
sequenceDiagram
    actor OP as Оператор
    participant UI as SPA
    participant API as Flask API
    participant DB as SQLite

    OP->>UI: Перевести → подразделение Л2
    UI->>API: POST /api/calls/{id}/transfer {transfer_to, notes}
    API->>DB: UPDATE state=transferred, result=escalated
    API-->>UI: 200 {record}
    Note over DB: заявка остаётся в истории с пометкой<br/>«передано на Л2 · подразделение»
```

## Загрузка интерфейса (boot)

```mermaid
sequenceDiagram
    participant B as Браузер
    participant F as Flask static
    participant API as Flask API
    participant DB as SQLite

    B->>F: GET / (index.html, css, js)
    F-->>B: файлы SPA
    B->>API: GET /api/bootstrap (boot.js)
    API->>DB: SELECT employees, articles, calls(queued),<br/>history, operators, analytics
    DB-->>API: строки
    API-->>B: 200 {DATA}
    B->>B: window.DATA = ответ, запуск app.js
    Note over B: ошибка сети → загрузка data.js<br/>(автономный демо-режим)
```
