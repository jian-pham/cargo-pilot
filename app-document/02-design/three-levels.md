# Three levels of people: design

- **Status:** Draft, waiting for the owner. The owner described the three levels on 2026-12-23. How they are done below is a
  proposal, except what is marked built.
- **Business:** [Tenants and subscriptions](../01-business/tenants-and-subscriptions.md),
  [roles and permissions](../01-business/roles-and-permissions.md)
- **Module:** `catalog` for level 1, `platform` for levels 2 and 3

## The levels

```mermaid
flowchart TB
    subgraph catalog[Catalog database]
        sys[1. System administrator] --> tenant[Tenant and its database]
        sys --> package[Package: programs, most users]
        package --> subscription[Subscription of the tenant]
    end
    subgraph own[Database of one tenant]
        admin[2. Tenant administrator] --> user[3. User, with one office]
        admin --> role[Role: controls on each screen]
        role --> user
    end
    tenant -. first administrator .-> admin
    subscription -. upper limit .-> role
```

| | 1. System administrator | 2. Tenant administrator | 3. User |
| --- | --- | --- | --- |
| Is | Us, who sell the service | A user with the role `ADMIN` | Anybody else in the tenant |
| Account in | Catalog, `system_account` | Tenant's database, `app_user` | Tenant's database, `app_user` |
| Signs in at | `/system`, with a login and password | `/login`, with company, login and password | The same |
| Token for (`aud`) | `cargopilot-system`, names no tenant | `cargopilot-api`, names the tenant | The same |
| Manages | Customers, tenants, connections, packages, subscriptions, other system administrators | Users, offices, roles and their controls | Nothing for others |
| Never | Sees a tenant's shipments or invoices | Goes beyond the package, or sees another tenant | Gives rights |

Levels 2 and 3 are the same kind of account. What differs is the role, so a tenant can have several administrators.

## May this user open this screen?

Each level narrows the one above. All four must be yes:

| # | Question | Set by | If not |
| --- | --- | --- | --- |
| 1 | Is the tenant active? | Level 1 | 403 `tenantSuspended`, at once |
| 2 | Does its package have the program? | Level 1 | Not in the menu. A call answers 403 `notInPackage` |
| 3 | Does a role of the user have the control? | Level 2 | Button not drawn. A call answers 403 `forbidden` |
| 4 | Does the record belong to an office the role covers? | Level 2 | 404: the user is not told that it exists |

Package and roles are looked up for each request, not read from the token, so a change works from the next request.

## A new tenant, from contract to first user

1. The system administrator adds the customer, the tenant, its connection and its subscription. The state is `PREPARING`.
2. Activating tests the connection and runs the migrations. These add the office `MAIN` and the four starting roles.
3. The system administrator enters the name and login of the **first administrator**. The answer shows a link once. It works
   for 24 hours and lets that person choose a password. Nobody at our side knows the password.
4. The tenant administrator sets the time zone of the office, then adds offices, roles and users.

The link is new in this design. Without it, somebody would have to insert the first user by hand in each database.

## Calls

Level 1, all under `/api/system`. A tenant's token is refused there, and a system token everywhere else.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/system/auth/login`, `/refresh`, `/logout` | Sign-in of system administrators |
| GET, POST, PUT | `/api/system/customers` | Customers |
| GET, POST, PUT | `/api/system/tenants` | Tenants. No answer has a database password |
| POST | `/api/system/tenants/{id}/activate`, `/suspend` | State |
| POST | `/api/system/tenants/{id}/first-administrator` | The link of step 3 |
| GET, POST, PUT | `/api/system/packages` | Packages and their programs |
| POST | `/api/system/tenants/{id}/subscriptions` | Give a package from a date |

Level 2: users and roles in [Roles and controls](roles-and-controls.md), and GET, POST, PUT `/api/offices`.

## Screens

| Level | Screens |
| --- | --- |
| 1 | `/system`: customers, tenants, packages. Its own layout, no tabs, one account at a time |
| 2 | In the normal application: users, offices, roles with the table of controls |
| 3 | The business screens |

## Risks

- **The two kinds of token must never be mixed up.** Each call checks `aud`. Tests try each token on the other's calls.
- **The system administrator is the most valuable account to steal.** A second factor belongs here first. Not designed yet.
- **Two lists of programs**, in the catalog and in each tenant's database, can disagree. Proposal: starting the application
  compares the codes, and refuses to start when the catalog lacks one.
- A lost last administrator: the link of step 3 can be made again, and that is logged.

## State

| Part | State |
| --- | --- |
| Sign-in of levels 2 and 3, one role and one office for each user | Built |
| Catalog tables, registering, activating and suspending a tenant | Being built, without calls or screens |
| Everything else in this file | Not built |

## Tasks

- [ ] 1. Join the catalog to the application (tenants AC-1, AC-7, AC-8)
- [ ] 2. Sign-in of system administrators and the two values of `aud` (tenants AC-6)
- [ ] 3. System calls for customers, tenants, packages and subscriptions (tenants AC-3, AC-4)
- [ ] 4. Check of state and package on each request (tenants AC-2, AC-5)
- [ ] 5. First administrator by link
- [ ] 6. Users, offices, roles and controls: the tasks of [Roles and controls](roles-and-controls.md)
- [ ] 7. Screens of level 1, then of level 2
