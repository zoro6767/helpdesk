# Модель данных (ER-диаграмма)

```mermaid
erDiagram
    EMPLOYEES ||--o{ TICKETS : "история тикетов"
    EMPLOYEES ||--o{ CALLS : "абонент"
    CALLS ||--o{ CALL_KB : "использованные статьи"
    ARTICLES ||--o{ CALL_KB : ""
    WORKPLACES ||--o{ CALLS : "рабочее место"
    OPERATORS ||--o{ CALLS : "обслужил"
    OPERATORS ||--o{ EVENTS : "события смены"
    REQUESTS ||--o{ CALLS : "связанные звонки"

    EMPLOYEES {
        text id PK
        text name
        text position
        text company
        text department
        text room
        text phone
        text ext
        text email
        text pc
        text ip
        text os
        text vpn
        int vip
    }
    TICKETS {
        int id PK
        text employee_id FK
        text date
        text number "номер заявки SD…"
        text topic
        text state "closed | open"
        text operator
    }
    WORKPLACES {
        text id PK
        text name
        text pc
        text ip
    }
    CALLS {
        text id PK
        text employee_id FK
        text workplace_id FK
        text direction "in | out"
        text priority "high | middle | low"
        text state "queued | active | done | transferred"
        text topic
        text category
        text phone
        int queued_at
        int started_at
        int finished_at
        int duration
        text result "resolved | escalated | missed"
        text operator
        text notes
        text transfer_to
        text ticket "Л1-№ заявки"
        text request_id FK "связанная заявка REQ-…"
    }
    REQUESTS {
        text id PK "REQ-10xx"
        text type "regular | incident"
        text title
        text description
        text caller
        text assignee
        text state "new | in_progress | ready | done"
        int overdue
        text due_text
    }
    CALL_KB {
        text call_id FK
        text article_id FK
    }
    ARTICLES {
        text id PK
        text title
        text category
        text tags
        text body
        int views
    }
    OPERATORS {
        text id PK
        text name
        text status
        text line
        int calls_today
        real rating
        int ratings
    }
    EVENTS {
        int id PK
        int at
        text kind
        text title
        text note
    }
    ANALYTICS_DAILY {
        text date PK
        int incoming
        int outgoing
        int missed
        int avg_wait
        int avg_in_duration
        int avg_out_duration
        real rating
    }
    ANALYTICS_HOURLY {
        int id PK
        text date
        int hour
        int incoming
        int outgoing
    }
```

## Особенности реализации

- Схема — SQLite, типы текстовые без жёстких ограничений длины; `*_at` —
  unix-mtime в миллисекундах (совместимо с `Date.now()` на фронтенде).
- Тестовая БД заполняется из `seed/seed.json` (синтетические данные,
  выгружаются из демо-набора скриптом `scripts/export_seed.js`).
- Пересоздание: `python run.py --reset-db` (или удаление `instance/helpdesk.db`).
- `employees.tickets` из демо-данных нормализованы в таблицу `TICKETS`.
- `CALL_KB` реализует связь «обращение ↔ использованные статьи БЗ».
- `CALLS.REQUEST_ID` ссылается на `REQUESTS.ID`: чип «Связанная заявка»
  в истории звонков ведёт к обращению в панели дежурного.
