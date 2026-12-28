# Three levels of people: design

- **Status:** Level 1 approved by the owner on 2026-12-23, built. Levels 2 and 3 follow the
  approved [roles and controls](roles-and-controls.md) and [users and offices](../01-business/users-and-offices.md).
- **Business:** [Tenants and subscriptions](../01-business/tenants-and-subscriptions.md),
  [users and offices](../01-business/users-and-offices.md), [roles and permissions](../01-business/roles-and-permissions.md)
- **Screens:** [Screens for administration](administration-screens.md)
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
| Signs in at | `/system`, a URL of its own in the same application, with a login and password | `/login`, with company, login and password | The same |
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
2. Activating tests the connection and runs the migrations. These add the four starting roles and one office, `MAIN`, which
   takes the time zone of the tenant. Repeating a failed activation adds nothing twice.
3. The system administrator enters the name and login of the **first administrator**. The answer shows a link once. It works
   for 24 hours and lets that person choose a password. Nobody at our side knows the password.
4. The tenant administrator renames the office, then adds offices, roles and users. Each new user gets such a link too.

One way for everybody: nobody but the user ever knows a password, and none is sent around.

## Calls

Level 1, all under `/api/system`. A tenant's token is refused there, and a system token everywhere else.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/system/auth/login`, `/refresh`, `/logout`, `/password` | Sign-in of system administrators, and using their link |
| GET, POST, PUT | `/api/system/administrators` | System administrators, and a new link for one |
| GET, POST, PUT | `/api/system/customers` | Customers |
| GET, POST, PUT | `/api/system/tenants` | Tenants. No answer has a database password |
| POST | `/api/system/tenants/{id}/activate`, `/suspend` | State |
| POST | `/api/system/tenants/{code}/first-administrator` | The link of step 3, also after a lost password |
| GET, POST, PUT | `/api/system/packages` | Packages and their programs |
| POST | `/api/system/tenants/{id}/subscriptions` | Give a package from a date |

Level 2: users and roles in [Roles and controls](roles-and-controls.md), and GET, POST, PUT `/api/offices`. The calls that make
and use a link are with the [screens](administration-screens.md).

## Accounts, sessions and links

The rules are the same for a tenant's users and for system administrators, and are written once, in `common.signin`. Each module
keeps its own tables and makes a `SignIn` for them.

- Five wrong passwords lock a login for 15 minutes. Every refusal reads `badCredentials`, also a locked or inactive account.
- A refresh token works once. Using it again ends the session, for the thief and the owner.
- A link carries a random token, of which only the hash is stored. It works once, for 24 hours, and a new one replaces it.
  Making one ends the person's sessions, and so does using it. The old password works until then, so a link made by mistake locks nobody out.
- A chosen password has at least 12 characters and at most 72 bytes, because BCrypt reads no more.
- A link leads to `/system/password#<token>` or `/password#<tenant>.<token>`, at the address in `PUBLIC_URL`.
- When Redis cannot be told that sessions are over, making a link, using it, or making somebody inactive changes nothing and
  answers 503.
- **A link for a tenant** adds an administrator only while the tenant has no active one. After that it helps an active `ADMIN` back
  in and is refused for anybody else. The catalog logs it. The tenant sees nothing yet but the changed user, because its own log
  ([History](history.md)) is not built.

## Between modules

- `catalog` asks `platform`, through its `api`, to set up the first office and administrator in the new database.
- That happens before the tenant is served: only the thread that activates it can reach the new database. A migration makes the
  office `MAIN` with UTC, and activating gives it the tenant's time zone unless somebody has changed the office since.
- `platform` alone signs tokens, so `catalog` asks it for those of system administrators too.
- `platform` needs the programs and the limit of users of the package. Asking `catalog` would close a circle, which the build
  refuses. `common` declares the question, as it does for companies (ADR 0009), and `catalog` answers it.
- The screens for offices, users and roles belong to every tenant and to no package, so question 2 does not apply to them.

## Risks

- **The two kinds of token must never be mixed up.** Each call checks `aud`. Tests try each token on the other's calls.
- **The system administrator is the most valuable account to steal.** A second factor belongs here first. Not designed yet.
- **Two lists of programs**, in the catalog and in each tenant's database, can disagree. Proposal: starting the application
  compares the codes, and refuses to start when the catalog lacks one.
- **The state of a tenant and its first office are in two databases**, which one transaction cannot cover. The tenant becomes
  active last.
- A lost last administrator: the link of step 3 can be made again, and that is logged.

## State

| Part | State |
| --- | --- |
| Sign-in of levels 2 and 3, several roles and one office for each user | Built |
| Catalog tables, registering, activating and suspending a tenant | Built |
| System calls for customers, packages, tenants, subscriptions and the log | Built |
| Check of the package on each request, and the most users of a package | Built |
| Calls for users, roles and their controls ([as built](roles-and-controls.md#as-built)) | Built, with the calls for [offices](offices.md) and the screens of all three |
| Sign-in and management of system administrators, the two kinds of token | Built |
| First office and first administrator of a tenant | Built |
| Everything else in this file | Not built |

## Tasks

- [ ] 1. Join the catalog to the application (tenants AC-1, AC-7, AC-8)
- [x] 2. Sign-in of system administrators and the two values of `aud` (tenants AC-6)
- [x] 3. System calls for customers, tenants, packages and subscriptions (tenants AC-3, AC-4)
- [x] 4. Check of state and package on each request (tenants AC-2, AC-5)
- [x] 5. First administrator by link, without its screen (tenants AC-10, AC-11)
- [x] 6. Users, offices, roles and controls: the tasks of [Roles and controls](roles-and-controls.md)
- [x] 7. Screens of level 1, then of level 2

## Answered by the owner on 2026-12-24

The first two are built since 2026-12-28 ([how to run it](../05-deployment/README.md#the-first-system-administrator)). The third is not.

1. **How is the first system administrator of a real environment made?** Development has `sysadmin`. The application is
   started once with a command, `--create-administrator=<login>`. It adds the account and prints a link on the operator's own
   screen, not in the log, and ends without serving anybody. It refuses while an active administrator exists.
   - Whoever can run it can already read the catalog's password, so it opens nothing new, and no default password exists.
   - Rejected: a password in an environment variable stays there and is known to many. A first visitor who names themselves
     administrator is a race that a stranger can win. Writing the row by hand needs a hash made elsewhere and leaves no log.
2. **What if the last administrator loses the password?** The same command makes a new link for an account that exists, and logs it.
3. **A second factor** for system administrators: yes, before the first real customer. Which kind is not designed yet.
