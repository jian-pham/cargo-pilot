# API

The list of every API. Load tests and penetration tests start here. `ApiListTest` fails when a row is missing, is left over,
or names another access than the `access-rules` files.

| Method | Path | Access | Request | Success | Refusals besides the general ones |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | public | `{tenant, loginId, password}` | 200, tokens | 401 `badCredentials` |
| POST | `/api/auth/refresh` | public | `{tenant, refreshToken}` | 200, new tokens | 401 `badRefreshToken` |
| POST | `/api/auth/logout` | public | `{tenant, refreshToken}` | 204, the session is over at once | 503 `unavailable` |
| POST | `/api/auth/password-link` | public | `{tenant, token, password}`, the parts of a link, and at least 12 characters and at most 72 bytes | 204, every session of that user is over | 401 `badLink`, 503 `unavailable` |
| POST | `/api/auth/logout-everywhere` | signed-in | | 204, every session of the caller is over | 503 `unavailable` |
| DELETE | `/api/users/{loginId}/sessions` | `user:write` | | 204, every session of that user is over | 404 `notFound`, 503 `unavailable` |
| GET | `/.well-known/jwks.json` | public | | 200, the public keys of access tokens, as RFC 7517 shapes them and not in an `Envelope` | |
| GET | `/api/context` | signed-in | | 200, user, office, time zone, permissions, and the screens in the order of the menu, each with its `area` and `group` | |
| GET | `/api/activities` | `activity:read` | `?from=&to=&loginId=&screen=&action=&result=&page=0&size=50`. Days as `2026-12-23` in the reader's office, both included; `result` is `done`, `refused` or a code | 200, one page of what users did, newest first | |
| GET | `/api/activities/{id}` | `activity:read` | | 200 `{activity, changes}` | 404 `notFound` |
| GET | `/api/partners` | `partner:read` | `?q=&page=0&size=50` | 200, one page | |
| GET | `/api/partners/{id}` | `partner:read` | | 200 | 404 `notFound` |
| GET | `/api/partners/{id}/history` | `partner:read` | `?page=0&size=50` | 200, one page of changes, newest first | 404 `notFound` |
| POST | `/api/partners` | `partner:write` | Partner | 201 | 409 `conflict` |
| PUT | `/api/partners/{id}` | `partner:write` | Partner with the `version` that was read | 200 | 404 `notFound`, 409 `staleVersion`, `conflict` |
| POST | `/api/system/auth/login` | public | `{loginId, password}` | 200, tokens | 401 `badCredentials` |
| POST | `/api/system/auth/refresh` | public | `{refreshToken}` | 200, new tokens | 401 `badRefreshToken` |
| POST | `/api/system/auth/logout` | public | `{refreshToken}` | 204, the session is over at once | 503 `unavailable` |
| POST | `/api/system/auth/password` | public | `{token, password}`, the token of a link, and at least 12 characters and at most 72 bytes | 204, every session of that person is over | 401 `badLink`, 503 `unavailable` |
| POST | `/api/system/tenants/{code}/first-administrator` | system | `{loginId, displayName, email}` | 201 `{link, expiresAt}`, every session of that user is over | 404 `notFound`, 409 `tenantState`, `administratorExists`, `notAdministrator`, 503 `unavailable` |
| GET | `/api/system/administrators` | system | `?q=&page=0&size=50` | 200, one page of `{id, loginId, displayName, active, version}` | |
| POST | `/api/system/administrators` | system | `{loginId, displayName}` | 201 `{administrator, link, expiresAt}` | 409 `conflict` |
| PUT | `/api/system/administrators/{id}` | system | `{displayName, active, version}` | 200, the administrator | 404 `notFound`, 409 `ownAccount`, `lastAdministrator`, `staleVersion`, 503 `unavailable` |
| POST | `/api/system/administrators/{id}/password-link` | system | | 201 `{link, expiresAt}`, every session of that person is over | 404 `notFound`, 503 `unavailable` |
| GET | `/api/system/context` | system | | 200 `{loginId, displayName}` | |

The access `system` needs the token of a system administrator (`aud` `cargopilot-system`), which opens nothing else. Every other
access but `public` needs the token of a tenant's user. A token of the other kind answers 401 `unauthenticated`.

Callers reach the list through the gateway, which passes on `/api` only and refuses a revoked session with 401
`unauthenticated` ([ADR 0008](decisions/0008-gateway-and-token-revocation.md)). It adds 502 and 504 `unavailable`, when the
application does not answer or is too slow.

Outside this list only `GET /actuator/health` answers, and in development the Swagger page at `/`
([ADR 0018](decisions/0018-openapi-per-module.md)). Anything else is refused.

## Bodies

- Success: `{ "data": ..., "meta": { "page", "size", "total" } | null }`.
- Refusal: `{ "status", "code", "message", "detail", "fields": [{ "name", "code", "message" }] }`. `message` is for the user, in the
  language of `Accept-Language` (`en`, `vi`). Programs read `code`. `detail` is English, for developers.
- A time in a request: epoch milliseconds. In an answer: `{ "epoch": 1766480400000, "local": "2025-12-23T04:00:00-05:00", "zone": "America/Toronto", "offset": "-05:00" }`
  ([ADR 0014](decisions/0014-time-and-office-time-zone.md)).

## General refusals

| Status | `code` | When |
| --- | --- | --- |
| 400 | `validation`, `malformed`, `badRequest` | A field, the body or the request itself is wrong |
| 401 | `unauthenticated` | No valid access token |
| 403 | `forbidden` | The permission is missing, or the address is not in the list |
| 405, 413, 415 | `methodNotAllowed`, `tooLarge`, `unsupportedMediaType` | |
| 500 | `internal` | A fault of ours. The log has it under the `X-Trace-Id` of the answer |
| 503 | `unavailable` | The database is down or too busy, or a session cannot be checked or revoked because Redis is down |

## For load and penetration tests

| API | Load | Attack to try |
| --- | --- | --- |
| `login` | Slow on purpose: bcrypt costs CPU. Measure it alone | Guessing passwords. A login locks for 15 minutes after five failures. **Not limited: many logins from one address** |
| `refresh` | | Using one token twice, also at the same moment: the whole session must end |
| `logout`, `logout-everywhere`, `users/{loginId}/sessions` | | The access token of an ended session, at once and by way of the gateway: 401. A login of another company |
| `context` | Called on every page load | A changed token, one of another company, one that expired |
| `partners` list | The heaviest read: `%text%` has no index. Try a large tenant and the last page | Text that is SQL, `size` above 200 |
| `partners/{id}` | | The number of a record of another company: 404, never its data |
| `partners` write | Two users on one record | Calling without the button, as a user who may only read; sending `id` or `createdBy` |

No load or penetration test has been run yet.
