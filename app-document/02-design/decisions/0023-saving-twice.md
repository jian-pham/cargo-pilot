# 0023. Saving twice makes one record

- **Date:** 2026-12-23
- **Status:** Accepted: the owner agreed on 2026-12-23, for every create. Built on 2026-12-28, but for points 7 and 8.

## Context

A user presses Save twice, or the network breaks after the backend saved and before the answer arrived, and they press again.
An update is safe: the version is stale and it is refused. A **create** has no version, so it would make a second invoice.

## Decision

1. **The button is off while a save is running.** That stops the double click, not the lost answer.
2. **Each call that creates a record, or acts on several, carries `Idempotency-Key`**, a UUID that the screen makes when the form
   opens. It keeps the key until a save succeeds, so a second press sends the same one.
3. **The module stores the key in the transaction that saves the record**: table `idempotency_key` in its own schema with the key, the
   user, the call, a hash of the request, the answer and the time. The key is unique with the user and the call.

| The key was seen before | Answer |
| --- | --- |
| No | The call runs |
| Yes, same request | The first answer again. Nothing runs |
| Yes, other request | 409 with its own error code |
| The first call is still running | The second waits for it, then gets its answer |

4. A failed call stores nothing, as its transaction is rolled back. The user corrects the form and saves with the same key.
5. Keys are deleted after 24 hours.
6. A create call without the key is refused with 400, so that no screen forgets it.
7. **Business rules guard it too**: a charge is on at most one live invoice, by a unique constraint and not only by a check in Java.
8. Messages can arrive twice as well. A receiver keeps the id of each event it has handled ([ADR 0004](0004-outbox-and-edi-service.md)).

## How it is built

- `@Once` on the method of the controller is all that a call needs. `OnceCalls` in `common/repeat` opens the transaction, stores the key, runs the call and stores its answer.
  The transaction of the service joins it. One that opens its own (`REQUIRES_NEW`) would not: registering a company was changed for that.
- **The key itself is not stored**, and the answer is encrypted with it. An answer can hold the link of a new user, and a request the password of a database: with the key in
  the table, everybody who can read the database could read them for a day. So the key must be a UUID, as a short one could be guessed.
- The request is compared as it was sent, byte by byte.
- A row of a table (`POST …/changes`) counts as "acts on several". Calls that are safe without a key, such as suspending, or a new password link, which replaces the one before
  it, are named with their reason in `ModuleBoundariesTest`. A new `POST` with neither fails there.
- In the frontend `api.create` takes the key of `useSaveKey`, or of `useTableSaveKey`. After `savedBefore` a form stays refused until it is opened again. A table gets a new key,
  because it stays open: the user was told, and codes and versions still refuse what is there already.
- A repeated call is one more action in the history, without a change.

Point 7 waits for the first invoice, and point 8 for a receiver that saves something.

## Rejected alternatives

- **Only switching off the button.** It does not help when the answer is lost.
- **Keys in Redis.** The key and the record are then not saved together: a crash between them gives a second record or a
  refusal of a good one.
- **Refusing records that look alike.** Two real invoices can be equal.

## Consequences

- Every create call that was there changed too: screen, backend and tests. A save costs two more statements.

## Answered by the owner on 2026-12-23

1. It applies to every create, so there is one rule to know.
