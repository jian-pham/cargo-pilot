# Administration by the three levels: design

- **Status:** Draft. The business files are not approved, so no screen here may be built yet.
- **Business:** [Tenants and subscriptions](../01-business/tenants-and-subscriptions.md),
  [users and offices](../01-business/users-and-offices.md), [roles](../01-business/roles-and-permissions.md)
- **Module:** `catalog` for the system administrator, `platform` for the tenant administrator

Who the three levels are is in [Architecture](architecture.md#three-levels-of-people). This file is how each one works.

## From a contract to a working user

```mermaid
flowchart TB
    subgraph L1["1. System administrator, catalog database"]
        customer[Customer] --> tenant[Tenant] --> connection[Database connection]
        tenant --> subscription[Subscription] --> package["Package: programs, most users"]
    end
    subgraph L2["2. Tenant administrator, the tenant's database"]
        office[Office and its time zone]
        role["Role: controls of each program"]
        user[User: one office, some roles]
        office --> user
        role --> user
    end
    subgraph L3["3. User"]
        screen[Screens and buttons]
    end
    connection -- "activation makes the first office and administrator" --> L2
    package -- "limits what a role can hold" --> role
    user --> screen
```

## May this user open this screen?

Each level narrows the one above. All four must be yes:

| # | Question | Set by | If not |
| --- | --- | --- | --- |
| 1 | Is the tenant active? | Level 1 | 403 `tenantSuspended`, at once |
| 2 | Does its package have the program? | Level 1 | Not in the menu. A call answers 403 `notInPackage` |
| 3 | Does a role of the user have the control? | Level 2 | The button is not drawn. A call answers 403 `forbidden` |
| 4 | Does the record belong to an office that role reaches? | Level 2 | 404: the user is not told that it exists |

State, package and roles are looked up for each request, not read from the token, so a change works from the next one.

## Two separate sign-ins

| | System administrator | Tenant administrator and user |
| --- | --- | --- |
| Address | `/system/login`, then `/system/...` | `/login`, then `/u/{n}/...` |
| Types | Login id, password | Company, login id, password |
| Token | Names no company, opens `/api/system/` only. `aud` is `cargopilot-system` | Names the company, never opens `/api/system/`. `aud` is `cargopilot-api` |
| Accounts in one browser | One | Up to ten |
| Frame | Its own menu, no tabs | The tabs |

Both are in the one frontend application. The system pages keep their token under names of their own, so the account
list never shows a system administrator. The tenant administrator has no separate place: their screens are programs
like any other, in the same tabs.

## Screens of the system administrator

| Path under `/system` | What is on it |
| --- | --- |
| `/tenants` | List: code, name, customer, country, package, end date, state. Filter by state |
| `/tenants/new` | Customer, company, connection with a test button, package and start, first office, first administrator |
| `/tenants/{code}` | The same facts, its subscriptions, its log. Buttons: activate, suspend, change the connection, new subscription |
| `/customers` | List and entry. Shows the tenants of each |
| `/packages` | List and entry: programs to tick, most users. Shows how many tenants a change reaches |
| `/administrators` | The system administrators |
| `/log` | Who did what, with a filter by tenant |

A saved connection shows host, database and user. The password field is always empty: typing replaces the old one.

## Screens of the tenant administrator

| Program | What is on it |
| --- | --- |
| `OFFICE` | List and entry: code, name, time zone chosen from a list, with the time there now |
| `USER` | List with office, roles and state, and "12 of 50 users". Entry; buttons for a temporary password and for making inactive |
| `ROLE` | List. Entry: a table of programs and controls to tick. Those outside the package are not shown |

## Calls

The calls for roles and users are in [Roles and controls](roles-and-controls.md). These are added:

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/system/auth/login`, `/refresh`, `/logout` | public | Sign-in of the system administrator |
| GET, POST, PUT | `/api/system/customers`, `/packages`, `/administrators` | system | Entry of each |
| GET, POST | `/api/system/tenants` | system | List, register |
| POST | `/api/system/tenants/{code}/activate`, `/suspend` | system | Change the state |
| PUT | `/api/system/tenants/{code}/connection` | system | Move or repair |
| POST | `/api/system/tenants/{code}/subscriptions` | system | Give a package from a date |
| GET | `/api/system/log` | system | Read the log |
| GET, POST, PUT | `/api/offices` | `office:read`, `office:write` | Offices |
| POST | `/api/users/{id}/temporary-password` | `user:write` | A new temporary password |
| POST | `/api/auth/password` | signed-in | Change one's own password |

New refusals, each 409: `officeInUse`, `userLimitReached`, `connectionFailed`. And 403 `passwordChangeRequired`.

## Between modules

- `catalog` asks `platform`, through its `api`, to make the first office and administrator in the new database.
- `platform` asks `catalog`, through its `api`, for the programs and the limit of users of the tenant's package.
- Those two calls form a circle, which the build refuses. `common` declares the question about the package, as it does for
  companies (ADR 0009), and `catalog` answers it. So only `catalog` depends on `platform`.

## Risks

- **The first administrator is made in another database than the tenant's state.** One transaction cannot cover both. The
  tenant becomes active last, and activation can be repeated without making a second administrator.
- **A system administrator who can reset a tenant administrator's password could sign in as them.** See the open
  question in the business file. It must at least be logged where the tenant can see it.
- **Two administrators add the last allowed user together.** Count and insert under one lock.

- **The system administrator is the most valuable account to steal.** A second factor belongs here first. Not designed yet.
- **Two lists of programs**, in the catalog and in each tenant's database, can disagree. Proposal: the application compares
  the codes when it starts, and does not start when the catalog lacks one.
- **The migration already makes an office**, `MAIN` in UTC, because every user needs one. Activation gives that office its name
  and time zone instead of adding a second.

## State

| Part | State |
| --- | --- |
| Sign-in to a tenant, one role and one office for each user | Built |
| Catalog tables; registering, activating and suspending a tenant | Being built, without calls or screens |
| Everything else in this file | Not built |

## Tasks

The tables and services of the catalog are being built under ADR 0009. After approval:

- [ ] 1. Sign-in of the system administrator, and the wall between the two kinds of token (tenants AC-6)
- [ ] 2. Calls for customers, packages, tenants and subscriptions (tenants AC-1, AC-7, AC-8)
- [ ] 3. First office and administrator at activation (tenants AC-10, AC-11)
- [ ] 4. Office and user calls, temporary passwords (users AC-1 to AC-8)
- [ ] 5. `/system` frame and sign-in, then its screens
- [ ] 6. `OFFICE` and `USER` screens, then `ROLE` with the tasks of [Roles and controls](roles-and-controls.md)
