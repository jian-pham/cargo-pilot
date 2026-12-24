# Offices: design

- **Status:** Approved (2026-12-24)
- **Business:** [Users and offices](../01-business/users-and-offices.md), approved
- **Module:** `platform`, `src/modules/platform`

## Tables

Nothing new but two rows of rights. `platform.office` has all it needs: `code` (unique, never changes), `name`, `time_zone`, `active`.

`program_control` gets `office:read` and `office:write`. `ADMIN` has them by itself, as it has every control.

## Calls

| Method | Path | Access | Body | Answer | Refusals |
| --- | --- | --- | --- | --- | --- |
| GET | `/api/offices` | `office:read` or `user:read` | `?q=&page=0&size=50` | 200, one page of `Office` | |
| GET | `/api/offices/{id}` | `office:read` | | 200 `Office` | 404 `notFound` |
| GET | `/api/offices/{id}/history` | `office:read` | `?page=0&size=50` | 200, one page of changes | 404 `notFound` |
| POST | `/api/offices` | `office:write` | `{code, name, timeZone}` | 201 `Office` | 409 `conflict` |
| PUT | `/api/offices/{id}` | `office:write` | `{name, timeZone, active, version}` | 200 `Office` | 404 `notFound`, 409 `officeInUse`, `staleVersion` |

Two calls beside these, both for whoever adds users: `GET /api/roles` is now open to `user:read` too, because a user needs a role as well as an
office, and `GET /api/user-limit` answers "12 of 50 users".

`Office` is `{id, code, name, timeZone, activeUsers, active, version}`.

- Whoever adds users needs the offices to choose from, so `user:read` is enough for the list.
- A time zone is a name such as `America/Toronto`. `-5` and `Etc/GMT+5` are refused, as they are for a tenant (AC-5).
- `officeInUse`: an office with active users stays active (AC-4). The check and the adding of a user use the same lock, so that nobody is
  put in an office that is being closed.
- After the end of the subscription offices are read only, as roles are.
- Each change is in the [history](history.md) without further work.

## A new time zone for an office with records

Records keep the moment, so nothing in them changes. Old times are then shown on the new clock, for example on a printed invoice that
is opened again. The screen asks before it saves this.

## Screens

`ADM_ORG_OFC`, area Administration: a list, and beside it one office ([ADR 0026](decisions/0026-where-a-record-opens.md)) with three tabs:
details, users, history. Its form has code, name, time zone from a list with the time there now, and active. The tab of users needs
`user:read` and calls `GET /api/users?office=`.
The migration that adds the screen gives the two rights their program.

## Risks

- A tenant could close all of its offices only after moving every user, which rule 7 makes impossible: a user always has an active one.

## Tasks

- [x] 1. Calls and rights (AC-2, AC-4, AC-5)
- [x] 2. Screen, with the question about another time zone
