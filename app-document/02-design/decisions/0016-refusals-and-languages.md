# 0016. One factory for refusals, in the language of the caller

- **Date:** 2026-12-23
- **Status:** The owner asked for languages in the backend and for exception advice. Built in the backend and the gateway.
  Point 5 is a proposal; the frontend still translates `code` itself.

## Context

Refusals were made in several places from texts in the code, in English only. Failures before a controller had another
shape, and a database that was down looked like a fault in the program.

## Decision

1. **Each reason is an enum constant** with its status and code: `CommonError` for general ones, one enum in the `domain.error`
   package of a module for its own. A published code never changes.
2. **`ApiErrors` makes every refusal body.** `ApiExceptionHandler` covers exceptions of controllers, `SecurityConfig` the
   security filter, `ErrorPageController` everything else. Nothing about the inside of the system reaches the caller.
3. A database that is down or too busy is 503 `unavailable`, not 500: the caller may try again.
4. **Texts are in `messages/{language}/{module}.properties`**, picked by `Accept-Language`; English when we lack the language. The
   application does not start when two languages have different keys. A test fails when a code has no text.
5. **The frontend should show `message`** and keep only the texts it needs when no answer arrives. Until then the same
   sentences exist twice.
6. Logs, `detail` and codes stay English.

## Rejected alternatives

- **Only codes, translated by the frontend.** That is how it was. Every new code needs a change in two applications, and
  other callers get no text at all.
- **Texts in the database.** They change with the code, not with the tenant.

## Consequences

A new code needs its text in each language at once. What Tomcat refuses before Spring sees it, such as a broken HTTP line,
still has Tomcat's own page.
