# 0024. System administrators have an address of their own

- **Date:** 2026-12-23
- **Status:** The owner decided on 2026-12-23: a URL of its own, its own rights and screens, one account at a time, and no second
  application. Points 2, 4 and 6 are how that is done and are proposed. Built on both sides.

## Context

System administrators have their accounts in the catalog, not in a tenant's database. Their work, rights and screens have nothing
in common with forwarding.

## Decision

1. **`/system`** in the same application, with its own sign-in at `/system/login`, frame, menu and screens. No tenant's page links to it.
2. **Its code is apart.** `app/system` has the pages and `src/system` the rest. That imports only `src/common`; no module or shell
   imports it. `pnpm run check` refuses the opposite. Its code and texts load only on its own pages.
3. **One account at a time**: no list of accounts and no number in the address.
4. **The refresh token stays with the frontend's server**, in an `HttpOnly` cookie sent only to `/api/system/auth`, and the access token
   in memory. Stealing this account is worth the most, and nothing here needs a readable token as
   [ADR 0003](0003-tokens-and-server-rendering.md) does.
5. **Its rights are a list of its own** in the catalog. They are no programs or controls of a tenant and cannot be given by one.
6. **The backend separates the two** by the token's `aud`: a tenant's token is refused at `/api/system`, a system token everywhere else.

7. **The language is in the address**: `/system/{lang}/{page}?{search}`, such as `/system/vi/packages?open=5`. The owner asked for it on
   2026-12-24, for the reason in [ADR 0013](0013-addresses.md): a link opens in the sender's language. An address without a language
   is sent on to the complete one. `/system/login` and `/system/password` have none, as `/login`. Before this it was only in the cookie.

8. **Its pages open in tabs**, as the screens of the tenants, with the same part of the code. The owner asked for it on 2026-12-24; before, one page
   replaced the other. The browser keeps the addresses of the open tabs in `sessionStorage`, and never a token.

## Rejected alternatives

- **A second build at a second address** (port 3001). Started, then the owner found it more than is needed: one more container and
  address to run. It would have kept the storage of the two apart.
- **A second frontend project.** The shared components need a package of their own, or are copied and drift apart.

## Consequences

Both sides share the browser's origin. A script injected into a tenant's page could make calls with the system cookie of a person
who is signed in to both in one browser. It cannot read the refresh token, but can ask for an access token. So system administrators should use a browser
profile of their own, and `/system` can be limited to our network at the gateway later.
