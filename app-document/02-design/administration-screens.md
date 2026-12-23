# Screens for administration: design

- **Status:** Draft. The business files are not approved, so no screen here may be built yet.
- **Business:** [Tenants and subscriptions](../01-business/tenants-and-subscriptions.md),
  [users and offices](../01-business/users-and-offices.md), [roles](../01-business/roles-and-permissions.md)
- **Module:** frontend `catalog` for level 1, `platform` for level 2

The levels, sign-ins, checks and calls are in [Three levels](three-levels.md). This file has only what a person sees.

## Two applications

- **System administration has its own address**, with its own sign-in, rights, menu and screens ([ADR 0024](decisions/0024-system-address.md)).
  No tabs and one account. Another address has another storage, so the list of accounts at `/login` never shows a system administrator.
- **A tenant administrator has no separate place.** Their screens are programs like any other, in the same tabs.

## Level 1: system administrator

| Path at the system address | What is on it |
| --- | --- |
| `/tenants` | List: code, name, customer, country, package, end date, state. Filter by state |
| `/tenants/new` | Customer, company, connection with a test button, package and start date |
| `/tenants/{code}` | The same facts, its subscriptions, its log. Buttons: activate, suspend, change the connection, new subscription, link for the first administrator |
| `/customers` | List and entry. Shows the tenants of each |
| `/packages` | List and entry: programs to tick, most users. Shows how many tenants a change reaches |
| `/administrators` | The system administrators |
| `/log` | Who did what, with a filter by tenant |

A saved connection shows host, database and user. The password field is always empty: typing replaces the old one.

## Level 2: tenant administrator

| Program | What is on it |
| --- | --- |
| `OFFICE` | List and entry: code, name, time zone chosen from a list, with the time there now |
| `USER` | List with office, roles and state, and "12 of 50 users". Entry; buttons for a new link and for making inactive |
| `ROLE` | List. Entry: a table of programs and controls to tick. Those outside the package are not shown |

A link is shown once with a copy button, and the text says that it works for 24 hours. It opens a page without tabs where
the person chooses a password.

## Calls these screens need besides those of the other files

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST, PUT | `/api/system/administrators` | System administrators |
| GET | `/api/system/log` | Read the log |
| POST | `/api/users/{id}/password-link` | A new link for a user |
| POST | `/api/auth/password-link` | Choose a password with the link, without being signed in |
| POST | `/api/auth/password` | Change one's own password |

New refusals, each 409: `officeInUse`, `userLimitReached`, `connectionFailed`. A used or old link: 401 `badLink`.

## Risks

- **A link in a browser's history or a log.** The secret goes after `#`, which is not sent to a server, and works once.
- **Two administrators add the last allowed user together.** Count and insert under one lock.

## Tasks

- [ ] 1. The second build with its frame and sign-in
- [ ] 2. Tenants, customers and packages, then the log and administrators
- [ ] 3. The page that opens a link and chooses a password (users AC-1)
- [ ] 4. `OFFICE` and `USER` (users AC-2 to AC-7), then `ROLE`
