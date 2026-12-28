# 0037. The backend is built of ports and adapters

- **Date:** 2026-12-29
- **Status:** Accepted: the owner asked for a hexagonal backend on 2026-12-28, chose that JPA entities stay in the domain, and that every part of the backend follows.
  Replaces points 1 to 3 of [ADR 0015](0015-backend-module-layout.md). Its points 4 to 7 still count.

## Context

The packages of ADR 0015 said what kind a class is, and not what it may know. Services used Spring Data, Redis and the classes that sign tokens or open connections directly, and classes with a
connection, a cache and a start-up job lay side by side in `config`.

## Decision

1. **A module has these packages and no others.** One that would be empty is left out. What each holds: [Backend](../backend.md).

   | Package | Holds | May know |
   | --- | --- | --- |
   | `domain` | Records, values, errors | `domain` |
   | `application` | Ports, the services behind them, DTOs, mappers | `domain`, `config` |
   | `adapter.in.*` | What calls the module: web, start-up, jobs | `application.port.in`, DTOs, `domain` without entities |
   | `adapter.out.*` | What the module calls: databases, Redis, tokens, files | `application`, `domain` |
   | `api` | What other modules may use | |
   | `config` | Beans and properties | Everything |

2. **A service is a port in `application.port.in`**, with its implementation `...ServiceImpl` in `application.service`.
3. **What a service needs from outside is a port in `application.port.out`**, named after what the application wants (`LocationStore`), not after what does it (`LocationRepository`).
   A repository extends its port and `JpaRepository`, and is not public. So there is no third class that only passes calls on.
4. **JPA entities are the domain model.** Annotations of JPA are allowed there, those of Hibernate where JPA has none (`@JdbcTypeCode`, `@BatchSize`), and no other technology.
5. **DTOs and mappers belong to the application.** The services take and give them, so in `adapter.in.web` the application would know an adapter.
6. **`common` goes by concern first** (`saving`, `history`, `security`), and has `port`, `adapter` and `config` inside a concern where it needs them. A small one stays flat.
7. `Page`, `Pageable`, `Sort` and `@Transactional` of Spring are allowed in the application.

`HexagonalTest` fails the build when one of these breaks. The gateway and the EDI service have the same split without a domain, because they have none.

## Rejected alternatives

- **A domain without JPA**, with a second class and a mapper for each record. Purer, but `Saves`, the version check and the history of changes live from entities that Hibernate watches. All of them would be written anew, for a
  change of database that nobody plans.
- **`common` split into `domain`, `application` and `adapter` at the top.** Each concern would lie in three places, and more of its classes would be public.
- **Keeping ADR 0015.** Less to learn, but nothing stopped a service from using a technology directly.

## Consequences

One interface more for each repository, and longer package names. A technology can be exchanged, or left out of a test, at its port.
