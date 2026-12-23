# 0003. Several accounts, readable tokens, and server rendering

- **Date:** 2026-12-23
- **Status:** Accepted

## Context

The owner wants several accounts in one browser, chosen by the URL as Google does (`/u/0`, `/u/1`), JWT without
httpOnly cookies, and server-rendered pages. A server cannot read localStorage, so tokens kept only there rule out
rendering any data on the server.

## Decision

1. The access token (15 minutes) is kept in a **cookie that scripts can read**, one per account, with path `/u/{n}`. The
   Next server reads it to render the first page with data. The browser reads it to send `Authorization: Bearer`.
2. The refresh token (8 hours, replaced at each use) stays in localStorage and never reaches the Next server.
3. The backend ignores cookies, so it needs no CSRF protection.
4. With no live token, the server sends the frame without data. The browser renews the token and loads the rest.
5. Changing account is a full page load, so no data crosses between accounts. Signing out covers all accounts.

## Rejected alternatives

- **httpOnly cookies.** Safer against script injection; the owner decided against them.
- **localStorage only.** The first version did this. Pages could not be rendered with data on the server.

## Consequences

An injected script could read every signed-in account's tokens. A Content-Security-Policy is needed before real use.
**Not done.** A revoked permission no longer works until the token expires: rights left the token ([ADR 0008](0008-gateway-and-token-revocation.md)).
