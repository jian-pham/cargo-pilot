# 0015. Every backend module has the same packages

- **Date:** 2026-12-23
- **Status:** Points 1 to 3 are superseded by [ADR 0037](0037-ports-and-adapters.md). The others: accepted, the owner asked for each point, built, and enforced by `ModuleBoundariesTest`.
  Replaces the data row of [ADR 0007](0007-technology-stack.md): JPA is now used for lists too.

## Context

The owner reads and maintains the code, and more modules will come. Whoever knows one module must find their way in all.

## Decision

1. **A module has these packages and no others:** `api`, `config`, `constant`, `controller`, `dto`, `entity`, `mapper`,
   `repository`, `service`, `service.impl`. One that would be empty is left out. What each holds: [Backend](../backend.md).
2. **A service is an interface, with its implementation in `service.impl`** named `...ServiceImpl`. Nobody outside that package
   uses the implementation.
3. Calls go down only: controller, service, repository. A controller sees no entity and no repository.
4. **JPA first.** SQL by hand only where JPA cannot do it, with the reason beside it. Technical tables such as the outbox use
   `JdbcClient`.
5. **MapStruct** maps between entity and DTO. A field nobody mapped fails the build.
6. **Every entity extends `BaseEntity`**: id, version, and who and when.
7. **Enums and constants before literals.** A fixed set of values is an enum, stored as text with a check in the database. A
   value used in two places is a constant. One used in a single class stays in that class.

## Rejected alternatives

- **Packages by feature inside a module.** Good for large modules, but every module would look different.
- **Services without an interface.** Less code, and Spring does not need one. The owner prefers the contract readable alone.
- **SQL for lists.** Faster when a list shows few of many columns. A slow list can still get a projection.

## Consequences

Each service costs one more file, and a change of its methods touches two.
