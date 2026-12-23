# 0024. System administrators have an address of their own

- **Date:** 2026-12-23
- **Status:** The owner decided on 2026-12-23 that system administration has its own address, rights and screens. How it is
  done below (points 2 to 7, except 5) is proposed. Nothing here is built.

## Context

The first design put system administration at `/system` inside the application that customers use. But its accounts are in the
catalog, not in a tenant's database, and the work, the rights and the screens have nothing in common with forwarding. On one
address the two would also share the browser's storage: a flaw in a customer's screen could then reach the token that opens every
tenant.

## Decision

1. **Its own address**: `http://localhost:3001` on a developer's machine, `admin.<our domain>` later. Customers never see a link to it.
2. **One code base, two builds.** `app-fe` is built once for customers and once for us. They share `src/common`: the same
   components, forms and theme. The frame, menu and screens of the second are in `src/system`, which imports no module of the
   tenants, and nothing imports it.
3. **Each build holds only its own part.** The customers' build has no system screen, and `/system` answers 404 there.
4. **Each server forwards only its own calls**: the system one `/api/system`, the customers' one everything else. The backend still
   checks `aud` on each call; this is a second lock.
5. **One account at a time**, as the owner decided: no list of accounts and no number in the address.
6. **The refresh token stays with the server**, in an `HttpOnly` cookie, and the access token in memory. Stealing this account is worth
   the most, and nothing here needs a readable token as [ADR 0003](0003-tokens-and-server-rendering.md) does.
7. **Its rights are a list of its own** in the catalog. They are no programs or controls of a tenant and cannot be given by one.

## Rejected alternatives

- **`/system` in the customers' application.** Less to run, but the storage is shared and customers download our screens.
- **A second frontend project.** The cleanest cut, but the shared components need a package of their own, or are copied and drift apart.
- **One build that looks at the address.** One image, but it carries both parts and a wrong setting shows the wrong one.

## Consequences

One more container and one more address to protect. It can later be opened only to our own network without touching the
customers' side. Links for a first password lead to the customers' address, so the backend must know it.
