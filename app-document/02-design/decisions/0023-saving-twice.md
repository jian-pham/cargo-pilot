# 0023. Saving twice makes one record

- **Date:** 2026-12-23
- **Status:** Proposed, waiting for the owner. Nothing here is built.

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

## Rejected alternatives

- **Only switching off the button.** It does not help when the answer is lost.
- **Keys in Redis.** The key and the record are then not saved together: a crash between them gives a second record or a
  refusal of a good one.
- **Refusing records that look alike.** Two real invoices can be equal.

## Consequences

- The existing create call, trade partner, changes too: screen, backend and tests.

## Open questions

1. Does it apply to every create or only to invoices? **Recommended: every create**, so there is one rule to know.
