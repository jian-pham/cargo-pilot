# API

Success: `{ "data": ..., "meta": { "page", "size", "total" } | null }`.
Refusal: `{ "status", "code", "detail", "fields": [{ "name", "code" }] }`. The frontend translates `code`.

| Call | Needs |
| --- | --- |
| `POST /api/auth/login` `{tenant, loginId, password}` | Nothing |
| `POST /api/auth/refresh`, `/logout` `{tenant, refreshToken}` | Nothing |
| `GET /api/context` | Any user: name, permissions, menu |
| `GET /api/partners?q=&page=&size=`, `GET /api/partners/{id}` | `partner:read` |
| `POST /api/partners`, `PUT /api/partners/{id}` | `partner:write` |

An update sends the `version` it read. A stale one gets 409 `staleVersion`.
