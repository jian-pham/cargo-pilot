# Architecture

- **Status:** Draft, waiting for the owner

How the parts fit together, and what `common` gives every module. Reasons and rejected alternatives are in the
[decisions](decisions/); this file does not repeat them. States: **Built**, **Building**, **Planned**.

## The parts

```mermaid
flowchart LR
    browser[Browser] --> web[Next.js]
    web --> gateway[Gateway]
    gateway --> app
    gateway -.revoked sessions.-> redis[(Redis)]
    subgraph app[Application: one process]
        platform
        master
        catalog
        shipment[shipment, freight, invoice]
    end
    app -.revokes.-> redis
    app --> catalogdb[(Catalog)]
    app --> tenants[(One database per company)]
    app -- outbox --> broker[RabbitMQ] --> edi[EDI service]
```

| Part | Does | State |
| --- | --- | --- |
| Next.js | Renders pages, forwards `/api` | Built, calls the application directly |
| Gateway | The only way in: routes, checks tokens and revocation | Planned, [ADR 0008](decisions/0008-gateway-and-token-revocation.md) |
| `platform` | Users, sign-in, menu. The only holder of the token private key | Built, without revocation of access tokens |
| `master` | Reference data | Built: trade partners |
| `catalog` | Companies, their connections, system administrators | Planned, [ADR 0009](decisions/0009-tenant-catalog.md) |
| `shipment`, `freight`, `invoice` | The business | Planned |
| EDI service | Turns events into partner messages | Built, without a producer |

## Rules between the parts

- A module uses another through its `api` package only, and owns its database schema ([ADR 0005](decisions/0005-modular-monolith.md)).
- `common` is a library. It holds no business rule and knows no module.
- Something enters `common` when every module needs it in the same form. Until then it stays in its module.

## What `common` gives

| Need | Provided by | State |
| --- | --- | --- |
| Success body | `Envelope.of(data)`, `Envelope.page(query, rows, total)` | Building |
| Refusal body | `Problem.notFound`, `.rule`, `.field`, and one handler for every other failure | Building |
| List request | `PageQuery`: search text, page, size, with limits | Built |
| Who is calling | `RequestContext` as a controller parameter: company, user, permissions, language | Building |
| Who and when, on every record | `StampedEntity`, see below | Building |
| Two people editing one record | `version`, refused with `staleVersion` | Built |
| The right company's database | `TenantContext`, set from the signed token only | Built |
| Token checking and permissions | `SecurityConfig`, `@PreAuthorize` | Built |
| Events that are not lost | `Outbox.add` in the caller's transaction ([ADR 0004](decisions/0004-outbox-and-edi-service.md)) | Built |
| Following one request | Trace, see below | Building |

A controller returns an `Envelope` and throws a `Problem`; it never builds a body itself. Requests are plain records with
validation. They have no wrapper: company and user come from the token, and a copy of them in the body could disagree.

## Who and when

Every business table has `created_by`, `created_at`, `updated_by` and `updated_at`, all mandatory.

- The values are set by the server: the user from the token, the time from the server's clock in UTC. A caller cannot send them.
- Work with no user, such as a scheduled job, is recorded as `system`.
- Entities get them by extending `StampedEntity`. SQL that writes directly must set them itself.
- Technical tables are exempt: `outbox_event`, `refresh_token` and the migration history.
- A test reads the real database and fails when a table lacks a column.

This records the last change only. A history of every change is not included and needs its own decision.

## Following one request

Each request has a trace id in the W3C `traceparent` format, made by OpenTelemetry through Micrometer.

1. A trace id that arrives is kept, otherwise one is made. The answer returns it in `X-Trace-Id`.
2. Every log line carries the trace id, the company and the user.
3. One line per request: method, path, status, duration. **Never** the body, the query string, a token or a password.
4. The outbox stores the trace of the request that made the event, so the EDI service's lines carry the same id.
5. Logs are text in development, and JSON lines elsewhere.

Traces go to a collector only when its address is configured. None is chosen yet.

## A write, from end to end

1. The gateway checks the token and the session (planned), and passes the request on.
2. The application checks the token again, and picks the company's database from it.
3. The controller checks the permission and the shape of the request.
4. The service, in one transaction, checks the rules and the version, saves, and adds an event if others must know.
5. The answer leaves. The relay sends the event afterwards, so a stopped broker does not stop the user.

## Not designed yet

Calls that are safe to repeat, limits on the number of calls, files, money and rounding, a history of changes. Each is
designed with the first feature that needs it.
