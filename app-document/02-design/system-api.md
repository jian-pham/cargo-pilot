# Calls for system administrators: design

- **Status:** Approved by the owner on 2026-12-24. The owner asked for system administration on 2026-12-23, with one account at a time.
  Both sides build against the shapes below. A row moves to [API](api.md) when the backend has it.
- **Business:** [Tenants and subscriptions](../01-business/tenants-and-subscriptions.md)
- **Levels and rules:** [Three levels](three-levels.md). **Screens:** [Screens for administration](administration-screens.md)

Everything is under `/api/system`, answers an `Envelope` or a refusal like every other call, and needs a token with `aud`
`cargopilot-system`, except the calls marked public. A page is asked for with `q`, `page` and `size`. `Moment` is the answer
form of a time in [API](api.md); a date is `2026-12-23`.

The languages are the same on both sites, so they have one public call outside: `GET /api/languages` in [API](api.md).

## Sign-in

| Method | Path | Request | Success | Refusals |
| --- | --- | --- | --- | --- |
| POST | `/auth/login`, public | `{loginId, password}` | 200 `{accessToken, expiresIn, refreshToken, displayName}` | 401 `badCredentials` |
| POST | `/auth/refresh`, public | `{refreshToken}` | 200, the same | 401 `badRefreshToken` |
| POST | `/auth/logout`, public | `{refreshToken}` | 204 | |
| POST | `/auth/password`, public | `{token, password}` | 204. Spends a link and sets the password | 401 `badLink` |
| GET | `/context` | | 200 `{loginId, displayName, shortcuts, animations}` | |
| PUT | `/shortcuts` | `{shortcuts}`, the keys this person chose; see [Shortcuts of a user](shortcuts-of-users.md) | 204 | |
| PUT | `/animations` | `{animations}`, whether this person wants to see things move | 204 | |

After several wrong passwords the answer stays `badCredentials`, also while the account is locked.

The refresh token never reaches a script: the frontend's server keeps it in an `HttpOnly` cookie and adds it to `refresh` and
`logout`. The access token is held in memory only, so a reload asks for a new one.

How the first system administrator of a real environment is made is not designed. In development it is `sysadmin`, password
`cargopilot`.

## Customers and packages

| Method | Path | Request | Success |
| --- | --- | --- | --- |
| GET | `/customers` | page | 200, a page of `Customer` |
| GET | `/customers/{id}` | | 200 `Customer` |
| POST | `/customers` | `{code, name, contact}` | 201 `Customer` |
| POST | `/customers/changes` | `{added: [{code, name, contact}], changed: [{id, name, contact, version}]}` | 200 `[Customer]`. Everything, or nothing; a refusal names the rows in `fields` |
| PUT | `/customers/{id}` | `{name, contact, version}` | 200 `Customer` |
| POST | `/customers/{id}/suspend`, `/customers/{id}/activate` | | 200 `Customer`. Suspending also suspends its active tenants; activating does not wake them |
| GET | `/programs` | | 200, every `Program`, also the `reserved` ones: see [API](api.md) |
| POST | `/programs` | `{code, name, names, controls}` | 201 `Program` |
| DELETE | `/programs/{code}` | | 204. Only for one that was added, else 409 `programOfProduct`; 409 `programInPackage` while one has it |
| GET | `/packages` | page | 200, a page of `Package` |
| GET | `/packages/{id}` | | 200 `Package` |
| POST | `/packages` | `{code, name, maxUsers, programs}` | 201 `Package` |
| POST | `/packages/changes` | `{added: [{code, name, maxUsers, programs}], changed: [{id, name, maxUsers, programs, version}]}` | 200 `[Package]`. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) |
| PUT | `/packages/{id}` | `{name, maxUsers, programs, version}` | 200 `Package` |

- `Customer`: `{id, code, name, contact, state, tenants, version}`. `state` is `ACTIVE` or `SUSPENDED`; `tenants` counts them.
- `Package`: `{id, code, name, maxUsers, programs, tenants, version}`. `programs` are codes; `tenants` counts those that have it today.
- Refusals: 404 `notFound`, 409 `conflict` for a code in use, 409 `staleVersion`.

## Tenants

The path has the code, which is unique and never changes.

| Method | Path | Request | Success | Refusals |
| --- | --- | --- | --- | --- |
| GET | `/tenants` | page, and `state`, `customer` (its code) | 200, a page of `TenantRow` | |
| GET | `/tenants/{code}` | | 200 `Tenant` | 404 `notFound` |
| POST | `/tenants` | `{code, name, customerCode, country, currency, timeZone, language, connection, packageCode, startsOn, endsOn}` | 201 `Tenant`, `PREPARING` | 409 `conflict`, `customerState` when the customer is not active |
| PUT | `/tenants/{code}` | `{name, language, version}` | 200 `Tenant` | 409 `staleVersion` |
| POST | `/tenants/connection-test` | `Connection` | 204 | 409 `connectionFailed`. `message` has the reason, never the password |
| PUT | `/tenants/{code}/connection` | `Connection` | 200 `Tenant` | 409 `connectionFailed`, `tenantState` |
| POST | `/tenants/{code}/activate` | | 200 `Tenant`. When it fails: still `PREPARING`, with `stateReason` | 409 `tenantState`, `customerState` |
| POST | `/tenants/{code}/suspend` | | 200 `Tenant` | 409 `tenantState` |
| POST | `/tenants/{code}/subscriptions` | `{packageCode, startsOn, endsOn}` | 201 `Tenant`. One without an end is closed the day before | 409 `subscriptionOverlap` |
| POST | `/tenants/{code}/first-administrator` | `{loginId, displayName, email}` | 201 `{link, expiresAt}`; `link` is shown once | 409 `tenantState` when not active |

- `TenantRow`: `{code, name, customerName, country, packageName, endsOn, state}`. The last two of the package are null without one in force.
- `Tenant`: `{code, name, customerCode, customerName, country, currency, timeZone, language, state, stateReason, connection, subscriptions, version}`.
- `Connection`: `{host, port, databaseName, username, password, poolSize}`. **No answer has `password`.** Changing a connection always
  needs it typed again.
- A connection test answers one of a few fixed reasons (not reachable, sign-in refused, database missing, no right to create), so the call
  cannot be used to explore our network. Each test is logged.
- The database and its user must exist before activation; nobody but an operator creates them. The screen says so.
- "In force today" follows the clock of the tenant's time zone. An open-ended subscription is closed the day before a new one only when
  the new one starts after it; a start on the same day or earlier is refused.
- `subscriptions`: `[{id, packageCode, packageName, startsOn, endsOn}]`, the newest first. `endsOn` null is until further notice.

## Administrators and the log

| Method | Path | Request | Success | Refusals |
| --- | --- | --- | --- | --- |
| GET | `/administrators` | page | 200, a page of `Administrator` | |
| GET | `/administrators/{id}` | | 200 `Administrator` | 404 `notFound` |
| POST | `/administrators` | `{loginId, displayName}` | 201 `{administrator, link, expiresAt}` | 409 `conflict` |
| POST | `/administrators/changes` | `{added: [{loginId, displayName}], changed: [{id, displayName, active, version}]}`, at most 200 of each | 200 `{added: [{administrator, link, expiresAt}], changed: [Administrator]}`, in the order given. Everything is saved, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) | 400 `validation` with the rows in `fields`, also for `changed[0].active` with `ownAccount` or `lastAdministrator`; 409 `staleVersion`; 503 `unavailable` |
| PUT | `/administrators/{id}` | `{displayName, active, version}` | 200 `Administrator` | 409 `lastAdministrator`, `ownAccount`, `staleVersion` |
| POST | `/administrators/{id}/password-link` | | 201 `{link, expiresAt}` | |
| GET | `/log` | page, and `tenant` (its code) | 200, a page of `LogLine`, the newest first | |

- `Administrator`: `{id, loginId, displayName, active, version}`. One cannot make oneself inactive. Making somebody inactive, or a new link,
  ends the sessions of that person at once.
- `LogLine`: `{id, at: Moment, by, action, tenantCode, before, after}`. `before` and `after` are objects of plain values, or null.
  `tenantCode` is null for a change of a customer, package or administrator, which then stands in the values.
- `link` for an administrator leads to `/system/password#<token>`. For a tenant's first administrator it leads to
  `/password#<tenant>.<token>`, which calls the public `POST /api/auth/password-link` with `{tenant, token, password}`.
