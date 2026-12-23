# 0021. Document numbers come from a counter row in the tenant's database

- **Date:** 2026-12-23
- **Status:** Proposed, waiting for the owner. Nothing here is built.

## Context

Shipments and invoices get a number that people read, print and search. Two people save at the same second and must not get
the same one. A shipment number may have a gap; for an invoice many tax offices ask why a number is missing.

## Decision

1. **The number is not the key.** Tables are joined by `id`. The number is a separate column, unique in the tenant.
2. **A counter row per series**: kind of document, office where the format has one, and period. Each module that gives numbers has
   the table `number_counter` in its own schema, as no SQL crosses schemas. The code is shared and lives in `common`.
3. **Taking a number is one statement**, `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`, in the transaction that saves the
   document. The second person waits a moment and gets the next number. If the save fails, the number is not used, so there are
   no gaps.
4. The unique constraint stays as the last guard.
5. **The period follows the calendar of the document's office** ([ADR 0014](0014-time-and-office-time-zone.md)), not UTC: at 18:00 on
   31 December in Vancouver the year is still the old one.
6. A number is never used again and never changes. A void invoice keeps its number.
7. **A shipment gets its number at the first save**, as `shipment.md` proposes; an invoice when it is made. The number of a House B/L is typed.
8. When a month's sequence passes 9999 the number becomes longer. It does not start again.

## Rejected alternatives

- **`MAX(number) + 1`.** Two people at once read the same maximum.
- **A PostgreSQL sequence.** Fast, but a failed save leaves a gap, and each office and month needs a sequence of its own.
- **A number from Redis.** It is outside the transaction, so it has gaps, and losing Redis could give a number twice.

## Consequences

- Saves of the same series wait for each other until the transaction ends. So the number is taken as late as possible and no
  call to another system happens in that transaction. The load test must include it.

## Open questions

1. Is a number counted per office or for the whole tenant? **Recommended: per office for invoices, with the office's code in the
   number; the whole tenant for shipments.**
2. The format of an invoice number. **Recommended: `TOR-2612-0001`**: office, year and month, sequence. The shipment's is question 3
   of [shipment.md](../../01-business/shipment.md).
3. May an invoice series have gaps? **Recommended: no**, which the counter row gives for free.
4. Does the system give the House B/L number? **Recommended: typed for now**, as the shipment file says.
