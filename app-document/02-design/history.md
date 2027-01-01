# History: design

- **Status:** Approved (2026-12-23)
- **Business:** [History](../01-business/history.md)
- **Module:** `common` records; each module shows the history of its own records; `platform` shows the actions
- **Decision:** [ADR 0019](decisions/0019-history-of-changes.md)

## One save, from the click to the history

```mermaid
sequenceDiagram
    participant S as Screen MDM_CMP_PTN_5
    participant N as Next /api
    participant B as Backend
    participant D as Tenant's database
    S->>N: PUT /api/partners/5, X-Screen: MDM_CMP_PTN
    N->>B: forwards both, and the trace id
    B->>D: one transaction: the partner, and a row in change_log
    B-->>S: the answer
    B->>D: a row in activity_log, with result and duration
```

## Tables

Both in schema `common`, only ever added to, so they have no `updated_by` or `version` and are no `BaseEntity`.

| Column | `change_log` | `activity_log` |
| --- | --- | --- |
| `at` `timestamptz` | yes | yes |
| `login_id`, `user_name`, `office_code` | yes | yes |
| `screen`, `api_method`, `api_path` | yes | yes |
| `trace_id` | yes | yes |
| `module`, `entity`, `record_id`, `record_code` | yes | when the call is about one record |
| `owner_entity`, `owner_id` | of a line: the record that it belongs to | |
| `action` | `CREATE`, `UPDATE`, `DELETE` | `SIGN_IN`, `SAVE`, `CONFIRM`, `PRINT`, ... |
| `changes` `jsonb` | `{"phone": ["905 555 0100", "905 555 0199"]}` | |
| `status`, `error_code`, `duration_ms` | | yes |
| `client_ip` | | sign-ins only |

- Who, screen and API are in both on purpose. A change must be complete without a row that is written later.
- `trace_id` joins the two, and joins both to the logs.
- Indexes: `change_log (entity, record_id, at)` and `(owner_entity, owner_id, at)`; `activity_log (at)` and `(login_id, at)`.
- Both are divided by month of UTC, so that old actions are dropped a month at a time. A default table takes a row whose month has
  none, so a save never fails for it. Every six hours a job makes the tables of the coming three months, moves out what the default
  table caught, and drops months of actions that ended more than 12 months ago (`cargopilot.history`).
- As built: one more index, `change_log (trace_id)`, for the changes of one action.
- A moment in `changes` is `{"epoch": ...}`. Of a list only what was taken away and what was added is kept:
  `{"permissions": [["partner:write"], []]}`. Several flushes of one transaction make one change.

## Where each value comes from

| Value | Source | Can the caller falsify it? |
| --- | --- | --- |
| Time | The server's clock | No |
| User, office | The signed token | No |
| API | The access rule that matched, so `/api/partners/{id}` and not each number | No |
| Screen | Header `X-Screen`, set by the frontend from the address of the open tab | **Yes.** So it informs, and proves nothing |
| Old and new values | Hibernate, comparing with what it loaded | No |

An unknown value in `X-Screen` is stored as empty.

The address of a sign-in is `X-Client-Address`, which the gateway sets to the address that connected to it, over anything the caller
sent. The frontend's server stands in front of the gateway, so for people in a browser it is that server's address until a
deployment decides how theirs is passed on. The application believes the header, so only the gateway may reach it.

## Backend

1. **Changes:** Hibernate listeners in `common` for insert, update, delete and collections, such as the rights of a role. Every
   entity is covered because every one extends `BaseEntity`; a developer writes nothing.
2. **`@NotInHistory`** on a field or an entity leaves it out: password hash, failure count, lock, the refresh tokens, and the
   columns of `BaseEntity`. A test signs in, changes a password and searches the whole table for hashes.
3. **What listeners do not see:** `@Modifying` queries and SQL by hand. Rule: business data changes through entities only. A test
   lists the few exceptions, which are technical today.
4. **Actions:** one filter around the request, for every method but `GET`. An access rule can name the action:
   `{ method: POST, path: "/api/shipments/{id}/confirm", action: CONFIRM }`; without it, `SAVE`. A `GET` that names an action,
   such as printing, is recorded too.
5. The row of an action is written after the answer's transaction, in one of its own, because a refused call rolls back. If that
   fails, the user's work stands and the log has an error.
6. As built, `SIGN_IN`, `SIGN_OUT`, `END_SESSIONS`, `MAKE_LINK` and `CHOOSE_PASSWORD` are actions too, and `NOT_RECORDED` leaves out
   the renewal of a session. For a sign-in the account is known from the sign-in itself, because there is no token yet.
7. **What a system administrator does inside a company** is written to its actions by the work itself, in the same transaction: the
   link for an administrator ([tenants](../01-business/tenants-and-subscriptions.md), answer 5). The user is then the login of the
   system administrator, without an office. Other calls under `/api/system` are in the log of the catalog only.
8. The code people know a record by is its field `code`, or the one with `@RecordCode`.
9. A list must be changed in place, or read before it is replaced. Otherwise nobody knows the old values, and the save fails.
10. The history of a record has the changes of its lines too, also of deleted ones, and the action of saving them names the record ([ADR 0043](decisions/0043-lines-of-a-record.md)).
11. A sign-in to a company that does not exist has no database to be written in. It is in the log only.

## Calls

| Method | Path | Access | Answer |
| --- | --- | --- | --- |
| GET | `/api/partners/{id}/history` | `partner:read` | One page of changes, newest first |
| GET | `/api/activities` | `activity:read` | One page. `?from=&to=&loginId=&screen=&action=&result=` |
| GET | `/api/activities/{id}` | `activity:read` | One action, and the changes with its trace id |

Each later module adds its own `/{id}/history`, so its own permission protects it. `common` does the reading; the module says
which fields need another right, and turns the id of a partner into a name. A time is `{epoch, local, zone, offset}` (ADR 0014).

## Frontend

- **`X-Screen`** is set in one place, the axios instance, from the tab in the address. `/api` of the Next server passes it on.
- **On a record:** a tab "History" in its panel: time, user, action, and `old → new` for each field. One
  component in `src/modules/platform/history`, given the path; other modules take `RecordHistory` from `platform/api`.
  Partners, offices and users have it.
  The fields of a record are named by the texts of its form,
  which `Changes.tsx` finds by the entity, so a field has one name. A record without a form yet has its names in `history.json`.
- **Screen `ADM_LOG_ACT`:** the data grid with filters in the address: user, dates, screen, action, result. "Detail" in the menu of a row opens a side panel over
  the list ([ADR 0026](decisions/0026-where-a-record-opens.md)), named in the address, with the changes, the API, the duration and the trace id with a copy button.
- Old values are struck out as well as coloured, so the difference does not depend on seeing colours.

## Risks

- **It grows without end.** Every save adds two rows. Months are dropped, not deleted by row.
- **A save takes longer.** Measured on 2026-12-24 with `SaveCostTest` on a developer's machine: a median of 7.7 ms before and 12.1 ms
  after, one save after the other. Not measured: many users at once, and tables with many rows.
- **An action can be missing** when the application stops between the answer and its row. A change cannot.
- **A field renamed later** no longer matches old rows. The migration that renames it must rename it in `changes` too.
- **Personal data** is copied into old values, and outlives a correction. To be decided before the first real customer.

## Tasks

- [x] 1. `change_log`, the listeners, `@NotInHistory` and their tests (AC-1, AC-3, AC-4, AC-6, AC-8)
- [x] 2. `X-Screen` through the frontend and the proxy (AC-1, AC-10)
- [x] 3. `activity_log`, the filter and sign-ins (AC-2, AC-6, AC-10)
- [x] 4. History of a partner: call and panel (AC-1, AC-5)
- [x] 5. Screen `ADM_LOG_ACT` (AC-2, AC-9)
- [ ] 6. Fields that need another right, with the first screen that has one (AC-7)
- [ ] 7. The name of another record instead of its number, with the first record that refers to one
