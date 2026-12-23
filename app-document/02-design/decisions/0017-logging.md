# 0017. Logs that show where a request died

- **Date:** 2026-12-23
- **Status:** Accepted: the owner asked for it. Built. No log store or trace collector is chosen.

## Decision

1. **Every line** has the time, level, service, trace id and span id; once the token is checked, also tenant and user, and in
   the application the office. Text in development, one JSON object per line elsewhere.
2. **One line per request:** method, path, status, duration, number of statements and their time. When it failed, also the
   deepest step that failed: `POST /api/partners 409 16ms, 1 sql 3ms at TradePartnerRepository.saveAndFlush`.
3. **Each step from controller to service to repository is a span** with its duration (`cargopilot.flow`).
4. **Every SQL statement is timed**, from JPA and by hand (`cargopilot.sql`).
5. Steps and statements are logged in development. Elsewhere only the slow ones, from 1 s and 500 ms, and failed statements.
   `LOGGING_LEVEL_CARGOPILOT_FLOW=DEBUG` and `LOGGING_LEVEL_CARGOPILOT_SQL=DEBUG` turn the rest on.
6. **Never logged:** passwords, tokens, bodies, query strings, arguments, and the values of a statement. A statement shows
   `?`, because the values are customers' data.

## Rejected alternatives

- **Hibernate's own SQL log.** It misses statements by hand, and its report of slow ones prints the values.
- **A log line written by hand in each method.** Somebody forgets it, and it hides the code.

## Consequences

A wrong value cannot be seen in the log; reproduce it with the trace id and the user. When a constraint refuses a write, the
driver's message is still logged, and it can quote the value that was refused.
