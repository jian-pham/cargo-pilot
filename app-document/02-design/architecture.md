# Architecture

- **Status:** Approved by the owner on 2026-12-24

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
| Next.js | Renders pages, forwards `/api` | Built. In Compose it calls the gateway, in a local run whatever answers on 8080 |
| Gateway | The only way in: routes, checks tokens and revocation | Built: [ADR 0008](decisions/0008-gateway-and-token-revocation.md) |
| `platform` | Users, sign-in, menu. The only holder of the token private key | Built. Publishes the public keys and tells the gateway which sessions are revoked |
| `master` | Reference data | Built: trade partners |
| `catalog` | Companies, their connections, system administrators | Building, [ADR 0009](decisions/0009-tenant-catalog.md). Built: its database, and adding, suspending and moving a company in code. Also its administrators, their sign-in, and the first administrator of a company |
| `shipment`, `freight`, `invoice` | The business | Planned |
| EDI service | Turns events into partner messages | Built, without a producer |

## Three levels of people

| Level | Kept in | Decides | State |
| --- | --- | --- | --- |
| System administrator | Catalog | Customers, tenants, their databases and subscriptions, and the programs in each package | Sign-in and the calls to manage administrators are built. No screens |
| Tenant administrator | The tenant's database | Users, offices, roles, and the controls of each role, within the package | The role exists. No calls or screens to manage it |
| User | The tenant's database | Nothing for others. Works within their roles and sees their office's clock | Built, with one role for each user |

A screen opens when the tenant's package has it **and** a role of the user allows it. Today only the role is checked.
The design: [Three levels of people](three-levels.md).

## Rules between the parts

- A module uses another through its `api` package only, and owns its database schema ([ADR 0005](decisions/0005-modular-monolith.md)).
- `common` is a library. It holds no business rule and knows no module.
- Something enters `common` when every module needs it in the same form. Until then it stays in its module.

## What `common` gives

| Need | Provided by | State |
| --- | --- | --- |
| Success body | `Envelope.of(data)`, `Envelope.page(result)` | Built |
| Refusal body | `Problem.of`, `.notFound`, `.field`; one factory and one handler for every failure ([ADR 0016](decisions/0016-refusals-and-languages.md)) | Built |
| List request | `PageQuery` in, `PageResult` out | Built |
| Who is calling | `RequestContext` as a controller parameter: company, user, office, time zone, permissions, language | Built |
| Who and when, on every record | `BaseEntity`, mandatory for every entity, see below | Built |
| Times on the clock of the user's office | `UserTime` ([ADR 0014](decisions/0014-time-and-office-time-zone.md)) | Built |
| Texts in the user's language | `messages/{language}/{module}.properties` | Built |
| Two people editing one record | `version`, refused with `staleVersion` | Built |
| The right company's database | `TenantContext`, set from the signed token only | Built |
| Token checking | `TokenConfig`, and `SecurityConfig` for who may call what | Built |
| Passwords, locks, sessions and links | `SignIn`, for the accounts of a company and of the catalog | Built |
| Which permission each API needs | `access-rules/<module>.yml` ([ADR 0010](decisions/0010-access-rules.md)) | Built |
| Which companies are active, and whether their database answers | `TenantRegistry`, supplied by `catalog` | Built |
| Events that are not lost | `Outbox.add` in the caller's transaction ([ADR 0004](decisions/0004-outbox-and-edi-service.md)) | Built |
| Following one request | Trace, see below | Built, except through the outbox |

A controller returns an `Envelope` and throws a `Problem`; it never builds a body itself. Requests are plain records with
validation. They have no wrapper: company and user come from the token, and a copy of them in the body could disagree.

## Who and when

Every business table has `created_by`, `created_at`, `updated_by` and `updated_at`, all mandatory.

- The values are set by the server: the user from the token, the time from the server's clock in UTC. A caller cannot send them.
- Work with no user, such as a scheduled job, is recorded as `system`.
- Entities get them by extending `BaseEntity`. SQL that writes directly must set them itself.
- Technical tables are exempt: `outbox_event`, `refresh_token` and the migration history.
- A test reads the real database and fails when a table lacks a column.

This records the last change only. The history of every change is a draft: [History](history.md).

## Following one request

What is logged, and what never is: [ADR 0017](decisions/0017-logging.md). Each request has a trace id in the W3C `traceparent` format, made by OpenTelemetry through Micrometer.

1. A trace id that arrives is kept, otherwise one is made. The answer returns it in `X-Trace-Id`.
2. Every log line carries it, with the span, the service, the company and the user.
3. Each step from controller to repository is a span of its own.
4. The outbox stores the trace id of the request that made the event, and the relay logs it when the event is not delivered.
   Planned: the event carries it, so the EDI service's lines have the same id.
5. Logs are text in development, and JSON lines elsewhere.

Traces go to a collector only when its address is configured. None is chosen yet.

## A write, from end to end

1. The gateway checks the token and the session and passes the request on.
2. The application checks the token again, and picks the company's database from it.
3. The access rules check the permission; the controller checks the shape of the request.
4. A call that creates something is first looked up by its `Idempotency-Key`: sent twice, it gets its first answer ([ADR 0023](decisions/0023-saving-twice.md)).
   The service, in one transaction, checks the rules and the version, saves, and adds an event if others must know.
5. The answer leaves. The relay sends the event afterwards, so a stopped broker does not stop the user.

## Not designed yet

Limits on the number of calls, files, and tax. Each is designed with the first feature that needs it.

Proposed and not built: money ([ADR 0020](decisions/0020-money-and-exchange-rates.md)), document numbers
([0021](decisions/0021-document-numbers.md)), and weights and measures ([0022](decisions/0022-weights-and-measures.md)).
