# 0005. A modular monolith whose modules can leave

- **Date:** 2026-12-23
- **Status:** Accepted

## Context

The owner wants one application now and an easy split into services later. What makes a split hard is rarely the
calls between classes; it is tables read by everyone.

## Decision

1. Each module is a Gradle project under `app-be/modules/`. `app` runs them all in one process. Today: `platform`
   (users, sign-in, menu) and `master` (reference data). Shipment, freight and invoice are added when built.
2. `common` is a library: response bodies, tenancy, token checking, persistence base, outbox. It knows no module and
   holds no business rule.
3. A module uses another only through that module's `api` package.
4. **Each module owns a database schema** of its own name, with its own migration history. No SQL, join or foreign key
   crosses schemas. Another module's data comes through its `api`, or is copied when it must not change later, such as
   a customer name on an invoice.
5. Only `platform` signs tokens. Checking them is in `common` and needs the public key alone.
6. A change another module may react to later goes through the outbox.
7. The frontend stays one app and mirrors the modules: `src/modules/<module>`, `src/common` which imports no module, and
   `src/shell` (tabs, routes), which joins them as `app` does. A module imports another only through its
   `api`. `pnpm run check` fails when this breaks.

`ModuleBoundariesTest` fails the build when 3 breaks, or when a module's SQL names another schema. Foreign keys in
migrations are not checked: reviewers must.

## Splitting a module out

Give it a main class and `common`, copy its schema, and replace its `api` implementation in the monolith with an HTTP
client. Its transactions with other modules must already be gone; that is the part to design at the time.

## Rejected alternatives

- **Packages only, in one Gradle project.** Less to configure, but a dependency between modules is never declared.
- **Shared tables with joins across modules.** Shorter list queries. It ties
  every module to every table and defeats the goal.
- **Services now.** Network calls and distributed transactions before the boundaries are proven.

## Consequences

A list that shows another module's data needs a second call or a stored copy. Creating an invoice will touch freight
and invoice in one transaction inside the monolith: allowed through `api`, and the hardest seam to cut later.
