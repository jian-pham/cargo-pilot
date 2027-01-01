# Schema

Each company has a database, and each module but `catalog` a schema in it (ADR 0005). The migrations in
`src/main/resources/db/migration/{module}` of each module are the source of truth.

| Schema | Tables |
| --- | --- |
| `common` | `outbox_event`; `change_log` and `activity_log`, one table for each month and `..._other` for the rest ([History](history.md)) |
| `platform` | `office`, `app_user`, `user_role`, `role`, `role_permission`, `refresh_token`, `menu_area`, `menu_group`, `program`, `program_control`, `menu_setting`, `setting_value`, `option_version`, `option_backup`, `choice` |
| `master` | `trade_partner`, `location` |
| `trial` | `bill`, only to try [logic options](logic-options.md#the-trial-bill); `demo_order`, `demo_order_line` and `demo_task`, only to show [what options do](option-effects.md#the-demo); `demo_bl`, the same on [a large screen](demo-bill-of-lading.md) |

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

A new screen or control needs a row in the catalog too, in `program` or `program_control` of a migration of `catalog`. The application
compares the two lists, without what is `own`, each time it opens a company's database. It does not serve a company that differs, and does not start when all do.

`menu_setting` is what the company changed in its menu, one row for an area, group or screen, and only the values that differ from the
standard. No key points from it to them: one that is gone is passed over ([Menu and programs](menu-management.md)).

`choice` holds what the fields of a company offer, with the code of its list. Which lists there are is in the source, `choice-lists/{module}.yml`. A record such as
`trade_partner.partner_group` keeps the code without a key, because no key crosses schemas ([Choice lists](choice-lists.md#tables)).

A role with `system`, which is `ADMIN`, has every control and no rows in `role_permission`. `app_user.role_code` is empty and not used:
only an old migration of the sample data still writes it, and a later one moves it to `user_role`.

## The catalog

One more database, `cargopilot_catalog`, with one schema, `catalog` (ADR 0009). It belongs to the `catalog` module alone and has
its own connection pool, persistence unit and migration history.

| Table | Holds |
| --- | --- |
| `customer` | Who pays |
| `tenant` | A company: a code that never changes, its country, currency, time zone, language and state, and in `logic` its [logic options](logic-options.md#data) |
| `tenant_database` | One for each tenant: address, user, encrypted password, the key that encrypted it, pool size |
| `program` | Every screen that is built, whether packages sell it (`sold`) and whether it is on (`active`), its main name, and in `buttons` what was set for its [buttons](buttons.md). Also those that the system administrator added (`own`), which no company's database has |
| `program_control` | The rights of each, and the buttons that its page brings: the same list as in every company but for those of `own` programs |
| `program_rules` | [Logic](logic.md#tables) that the system administrator adds to a save: one row for each saved version of all rules of a program. The latest counts, and none is changed |
| `package`, `package_program` | What is sold together |
| `menu_setting` | What the standard menu changes of the product, the same shape as in a company. For a program also that it is shown: `hidden` false |
| `starting_role`, `starting_role_control` | What the roles of a new company may do. Read when it is activated for the first time |
| `subscription` | A tenant's package for a period. The database refuses two that overlap |
| `system_account` | System administrators, with the hash of the link that may choose their password |
| `system_setting` | What each of them set differently from the product, such as shortcuts and animations: the login ID, a name and a `jsonb` value |
| `system_refresh_token` | Their sessions, as `refresh_token` in a company's database |
| `audit_log` | Each change by a system administrator, before and after, without any password. The tenant is empty for a customer, package, program, menu entry, starting role or administrator |

```mermaid
erDiagram
    customer ||--o{ tenant : owns
    tenant ||--o| tenant_database : "is stored in"
    tenant ||--o{ subscription : has
    package ||--o{ subscription : "is sold as"
    package ||--o{ package_program : lists
    program ||--o{ package_program : "is in"
    program ||--o{ program_control : "can be allowed on"
    program ||--o{ program_rules : "has versions of"
    starting_role ||--o{ starting_role_control : gives
    program_control ||--o{ starting_role_control : "is given by"
    system_account ||--o{ system_refresh_token : holds
```

The application keeps packages, subscriptions, programs and the standard menu in memory and checks them on each request.

`migration-dev` adds demo users, offices and partners to `acme` and `globex`, and to the catalog one customer with these two and the
system administrator `sysadmin`. It runs only in the `dev` profile. A tenant added on a screen starts empty there too. The two connections are written by the application at each start, encrypted with that machine's key.
