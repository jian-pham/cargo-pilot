# 0019. History is caught by Hibernate and kept in the tenant's database

- **Date:** 2026-12-23
- **Status:** Accepted: the owner approved the [design](../history.md) on 2026-12-23. The backend is built, the frontend is not.

## Context

The owner wants to see what each user did, and every change from the old value to the new one, with screen, API and time.
`BaseEntity` records the last change only, and without the old value.

## Decision

1. Hibernate listeners in `common` write each change to `change_log`, in the transaction of the change.
2. A filter writes each action to `activity_log`, after the answer. Refused calls are there too.
3. Both tables are in the tenant's own database, so one tenant's history never lies beside another's.
4. Business data is changed through entities only. The exceptions are listed in a test.

The tables and calls are in [History](../history.md).

## Rejected alternatives

- **Hibernate Envers.** It copies whole rows into a second table for each entity. Showing old and new means comparing rows, and
  every migration is written twice.
- **Database triggers.** They see SQL by hand too, but not the user, the screen or the API, and the rules leave the Java code.
- **A call in each service.** Somebody forgets it, and nobody notices.
- **The application log.** It holds no values on purpose (ADR 0017), and is not kept for years.

## Consequences

Each save writes more. SQL by hand leaves no history. Whoever has the password of the database can still change it.
