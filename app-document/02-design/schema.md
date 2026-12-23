# Schema

Each company has a database, and each module a schema in it (ADR 0005). The migrations in
`src/main/resources/db/migration/{module}` of each module are the source of truth.

| Schema | Tables |
| --- | --- |
| `common` | `outbox_event` |
| `platform` | `office`, `app_user`, `role`, `role_permission`, `refresh_token`, `program` |
| `master` | `trade_partner` |

```mermaid
erDiagram
    role ||--o{ role_permission : grants
    role ||--o{ app_user : has
    office ||--o{ app_user : "sets the clock of"
    app_user ||--o{ refresh_token : holds
    program { varchar permission "shown to roles that hold it" }
    trade_partner { int version "optimistic lock" }
    outbox_event { timestamptz sent_at "null until the broker confirms" }
```

`migration-dev` adds demo users, offices and partners. It runs only in the `dev` profile.
