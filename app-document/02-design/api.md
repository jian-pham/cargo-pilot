# API

The list of every API. Load tests and penetration tests start here. `ApiListTest` fails when a row is missing, is left over,
or names another access than the `access-rules` files.

| Method | Path | Access | Request | Success | Refusals besides the general ones |
| --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/login` | public | `{tenant, loginId, password}` | 200, tokens | 401 `badCredentials` |
| POST | `/api/auth/refresh` | public | `{tenant, refreshToken}` | 200, new tokens | 401 `badRefreshToken` |
| POST | `/api/auth/logout` | public | `{tenant, refreshToken}` | 204 | |
| GET | `/api/context` | signed-in | | 200, user, office, time zone, permissions, menu | |
| GET | `/api/partners` | `partner:read` | `?q=&page=0&size=50` | 200, one page | |
| GET | `/api/partners/{id}` | `partner:read` | | 200 | 404 `notFound` |
| POST | `/api/partners` | `partner:write` | Partner | 201 | 409 `conflict` |
| PUT | `/api/partners/{id}` | `partner:write` | Partner with the `version` that was read | 200 | 404 `notFound`, 409 `staleVersion`, `conflict` |

Outside this list only `GET /actuator/health` answers, and in development the Swagger page at `/`
([ADR 0018](decisions/0018-openapi-per-module.md)). Anything else is refused.

## Bodies

- Success: `{ "data": ..., "meta": { "page", "size", "total" } | null }`.
- Refusal: `{ "status", "code", "message", "detail", "fields": [{ "name", "code", "message" }] }`. `message` is for the user, in the
  language of `Accept-Language` (`en`, `vi`). Programs read `code`. `detail` is English, for developers.
- A time in a request: epoch milliseconds. In an answer: `{ "epoch": 1766480400000, "local": "2025-12-23T04:00:00-05:00", "zone": "America/Toronto" }`
  ([ADR 0014](decisions/0014-time-and-office-time-zone.md)).

## General refusals

| Status | `code` | When |
| --- | --- | --- |
| 400 | `validation`, `malformed`, `badRequest` | A field, the body or the request itself is wrong |
| 401 | `unauthenticated` | No valid access token |
| 403 | `forbidden` | The permission is missing, or the address is not in the list |
| 405, 413, 415 | `methodNotAllowed`, `tooLarge`, `unsupportedMediaType` | |
| 500 | `internal` | A fault of ours. The log has it under the `X-Trace-Id` of the answer |
| 503 | `unavailable` | The database is down or too busy |

## For load and penetration tests

| API | Load | Attack to try |
| --- | --- | --- |
| `login` | Slow on purpose: bcrypt costs CPU. Measure it alone | Guessing passwords. A login locks for 15 minutes after five failures. **Not limited: many logins from one address** |
| `refresh` | | Using one token twice, also at the same moment: the whole session must end |
| `context` | Called on every page load | A changed token, one of another company, one that expired |
| `partners` list | The heaviest read: `%text%` has no index. Try a large tenant and the last page | Text that is SQL, `size` above 200 |
| `partners/{id}` | | The number of a record of another company: 404, never its data |
| `partners` write | Two users on one record | Calling without the button, as a user who may only read; sending `id` or `createdBy` |

No load or penetration test has been run yet.
