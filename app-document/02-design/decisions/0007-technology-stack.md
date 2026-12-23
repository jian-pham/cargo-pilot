# 0007. Technology stack

- **Date:** 2026-12-23
- **Status:** Accepted. The data row is replaced by [ADR 0015](0015-backend-module-layout.md): JPA for lists too.

## Context

The skeleton chose its libraries without a record. The next feature, shipment, needs a partner picker, date fields and
dialogs, and a second set of request and response types. The criterion is to use each framework fully, not to run the least.

## Decision

| Part | Choice |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Gradle |
| Data | PostgreSQL, Flyway. JPA for writes, for the version check and audit columns; `JdbcClient` for list reads |
| Messages | RabbitMQ behind the outbox (ADR 0004) |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, next-intl |
| Frontend state | TanStack Query for backend data, TanStack Form for forms, Zustand for the open tabs only |
| Calls from the browser | axios behind TanStack Query hooks ([ADR 0011](0011-frontend-calls-and-components.md)) |
| Components | **shadcn/ui** on Base UI (ADR 0011), added one at a time, when a screen needs it |
| API types | **Generated from the backend's OpenAPI document**, never written by hand |
| Lint | **ESLint**, part of `pnpm run check` |
| Tests | JUnit with Testcontainers, ArchUnit, Playwright, k6 |

## Rejected alternatives

- **Our own components.** A picker or dialog that works with a keyboard and a screen reader is weeks of work.
- **A packaged component suite such as MUI or Ant Design.** Complete sooner, but brings its own styling beside Tailwind.
- **Handwritten API types.** Fine for one screen. Nothing fails when the two sides drift apart.
- **JPA for lists too.** Loads whole entities to show a few columns.

## Consequences

Components from shadcn/ui are copied into the repository, so their updates are ours to merge.
Not built when this was written: shadcn/ui, the OpenAPI document and the generated types.
Still open: the print library for invoices, decided with its feature. The grid is [ADR 0012](0012-gridnova-data-grid.md).
