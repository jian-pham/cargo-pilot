# 0004. EDI is a separate service behind an outbox

- **Date:** 2026-12-23
- **Status:** Accepted

## Decision

A business change writes its event to `outbox_event` in the same transaction. A relay publishes it to RabbitMQ and marks
it sent after the broker confirms it and a queue has taken it. The `edi` service consumes it, skips repeats by event id, and
moves a message that keeps failing to `edi.outbound.dead`.

## Rejected alternatives

- **Calling EDI during Save.** An EDI failure would block the user.
- **Publishing right after commit.** A crash in between loses the event.

## Consequences

- Delivery is at least once. Events may arrive in another order than they were written.
- The queue belongs to its receiver: the `edi` service declares it, and the application knows no queue. Before EDI has started
  once against a broker, the queue does not exist; the broker returns the event, and the relay keeps it and tries again after
  1 s, 2 s, 4 s, up to about 4 minutes. Other events go on. Each attempt is a warning with the trace id of the request.
- One queue is enough for an event to count as sent. With a second receiver, a queue that is missing is not noticed.
- EDI remembers handled events as empty files in `.handled` of its output directory, and nothing deletes them. The compose stack
  gives that directory no volume, so a new container forgets them.
- Nothing writes to the outbox yet: the first producer comes with the shipment screen. The relay is tested against a real
  broker; the whole way to an EDI file was checked by hand with an inserted event.
