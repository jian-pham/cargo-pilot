# 0004. EDI is a separate service behind an outbox

- **Date:** 2026-12-23
- **Status:** Accepted

## Decision

A business change writes its event to `outbox_event` in the same transaction. A relay publishes it to RabbitMQ and marks
it sent after the broker confirms. The `edi` service consumes it, skips repeats by event id, and moves a message that
keeps failing to `edi.outbound.dead`.

## Rejected alternatives

- **Calling EDI during Save.** An EDI failure would block the user.
- **Publishing right after commit.** A crash in between loses the event.

## Consequences

Delivery is at least once. Nothing writes to the outbox yet: the first producer comes with the shipment screen. The path
was checked by hand with an inserted event, including a repeat; it has no automated test.
