# Screens for administration: design

- **Status:** Approved: level 1 on 2026-12-23, level 2 on 2026-12-24
- **Business:** [Tenants and subscriptions](../01-business/tenants-and-subscriptions.md),
  [users and offices](../01-business/users-and-offices.md), [roles](../01-business/roles-and-permissions.md)
- **Module:** frontend `src/system` for level 1, `platform` for level 2

The levels, sign-ins, checks and calls are in [Three levels](three-levels.md). This file has only what a person sees.

## Two places

- **System administration is at `/system/{lang}`**, with its own sign-in, rights, menu and screens ([ADR 0024](decisions/0024-system-address.md)).
  The same tabs as for tenants, and one account. The list of accounts at `/login` never shows a system administrator.
- **A tenant administrator has no separate place.** Their screens are programs like any other, in the same tabs.

## Level 1: system administrator

| Path below `/system/{lang}` | What is on it |
| --- | --- |
| `/tenants` | List: code, name, customer, country, package, end date, state. Filter by state |
| `/tenants/new` | Customer, company, connection with a test button, package and start date |
| `/tenants?open={code}` | The same facts, with a tab each for the connection and the subscriptions, and a link to its log. Buttons: activate, suspend, change the connection, new subscription, link for the first administrator |
| `/customers` | List and entry. The panel of a customer has two tabs: its details, and the table of its tenants, where a code opens that tenant |
| `/packages` | List, with most users and the programs to tick in its cells. Save says how many tenants a change reaches, and which screens they lose |
| `/administrators` | List and entry. Button: new password link |
| `/log` | Who did what, with a filter by tenant |

Tenants, customers, packages and administrators open in a side panel over their list ([ADR 0026](decisions/0026-where-a-record-opens.md)). Customers, packages and administrators are added and changed
cell by cell and saved together ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)); the link for the password of each new administrator then stands above the table. A new tenant
has too many fields for it, so it has a tab, which closes when the tenant is saved. The forms of a tenant, for its connection, a subscription and the first administrator, stand in
its panel too, one at a time. The buttons of each part are in the bottom right corner of the panel.

A saved connection shows host, database and user. The password field is always empty: typing replaces the old one.

## Level 2: tenant administrator

Offices and users open beside their list, roles in a tab ([ADR 0026](decisions/0026-where-a-record-opens.md)).

| Program | What is on it |
| --- | --- |
| `ADM_ORG_OFC` | List and entry: code, name, time zone chosen from a list, with the time there now |
| `ADM_ORG_USR` | List with office, roles and state, and "12 of 50 users". Entry; buttons for a new link and for making inactive |
| `ADM_ORG_ROL` | List. Entry: a table of programs and controls to tick. Those outside the package are not shown |

A link is shown once with a copy button, and the text says that it works for 24 hours. It opens a page without tabs where
the person chooses a password.

The calls of level 1 are in [Calls for system administrators](system-api.md).

## Calls these screens need for level 2

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/users/{id}/password-link` | A new link for a user |
| POST | `/api/auth/password-link` | Choose a password with the link, without being signed in |
| POST | `/api/auth/password` | Change one's own password |

New refusals, each 409: `officeInUse`, `userLimitReached`, `connectionFailed`. A used or old link: 401 `badLink`.

## Risks

- **A link in a browser's history or a log.** The secret goes after `#`, which is not sent to a server, and works once.
- **Two administrators add the last allowed user together.** Count and insert under one lock.

## Tasks

- [x] 1. The frame and sign-in
- [x] 2. Tenants, customers and packages, then the log and administrators
- [x] 3. The page that opens a link and chooses a password (users AC-1)
- [x] 4. `ADM_ORG_OFC` and `ADM_ORG_USR` (users AC-2 to AC-7), then `ADM_ORG_ROL`
