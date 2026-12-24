# Schema

Each company has a database, and each module but `catalog` a schema in it (ADR 0005). The migrations in
`src/main/resources/db/migration/{module}` of each module are the source of truth.

| Schema | Tables |
| --- | --- |
| `common` | `outbox_event`; `change_log` and `activity_log`, one table for each month and `..._other` for the rest ([History](history.md)) |
| `platform` | `office`, `app_user`, `user_role`, `role`, `role_permission`, `refresh_token`, `menu_area`, `menu_group`, `program`, `program_control`, `setting_value`, `option_version`, `option_backup` |
| `master` | `trade_partner` |

```mermaid
erDiagram
    role ||--o{ role_permission : grants
    program |o--o{ program_control : "can be allowed on"
    program_control ||--o{ role_permission : "is granted by"
    role ||--o{ user_role : "is given by"
    app_user ||--o{ user_role : has
    office ||--o{ app_user : "sets the clock of"
    app_user |o--o{ setting_value : "has of their own"
    app_user ||--o{ refresh_token : holds
    menu_area ||--o{ menu_group : holds
    menu_group ||--o{ program : holds
    program { varchar permission "shown to roles that hold it" }
    trade_partner { int version "optimistic lock" }
    outbox_event {
        timestamptz sent_at "null until the broker confirms and a queue took it"
        timestamptz next_attempt_at "later after each failure"
        varchar trace_id "of the request that made it"
    }
```

`program_control` is what can be allowed on a screen, with its names. Its code is the permission itself, such as `partner:write`. A
migration that adds a screen adds its controls too, and one that adds the screen of an older right sets `program_code` on it.

A role with `system`, which is `ADMIN`, has every control and no rows in `role_permission`. `app_user.role_code` is empty and not used:
only an old migration of the sample data still writes it, and a later one moves it to `user_role`.

## The catalog

One more database, `cargopilot_catalog`, with one schema, `catalog` (ADR 0009). It belongs to the `catalog` module alone and has
its own connection pool, persistence unit and migration history.

| Table | Holds |
| --- | --- |
| `customer` | Who pays |
| `tenant` | A company: a code that never changes, its country, currency, time zone, language and state |
| `tenant_database` | One for each tenant: address, user, encrypted password, the key that encrypted it, pool size |
| `program`, `package`, `package_program` | What can be sold, and in which package |
| `subscription` | A tenant's package for a period. The database refuses two that overlap |
| `system_account` | System administrators, with the hash of the link that may choose their password |
| `system_refresh_token` | Their sessions, as `refresh_token` in a company's database |
| `audit_log` | Each change by a system administrator, before and after, without any password. The tenant is empty for a customer, package or administrator |

```mermaid
erDiagram
    customer ||--o{ tenant : owns
    tenant ||--o| tenant_database : "is stored in"
    tenant ||--o{ subscription : has
    package ||--o{ subscription : "is sold as"
    package ||--o{ package_program : lists
    program ||--o{ package_program : "is in"
    system_account ||--o{ system_refresh_token : holds
```

The application keeps packages and subscriptions in memory and checks them on each request.

`migration-dev` adds demo users, offices and partners to `acme` and `globex`, and to the catalog one customer with these two and the
system administrator `sysadmin`. It runs only in the `dev` profile. A tenant added on a screen starts empty there too. The two connections are written by the application at each start, encrypted with that machine's key.
