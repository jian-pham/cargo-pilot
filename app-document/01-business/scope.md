# Business scope

One vertical slice: **Shipment → Freight → Invoice → print → EDI**. Few screens, every layer.

**The business modules are a demo for now**, as the owner said on 2026-12-23: the business is not settled. They exist to prove
the foundation, so their rules, fields and number formats may change, and nothing in the foundation may depend on them.

| Step | Screen | State |
| --- | --- | --- |
| Trade partner: customers, shippers, consignees, carriers | List, entry | Built |
| Shipment: a house B/L with parties, ports, vessel, dates | List, entry | Not built |
| Freight: what is charged (AR) and what it costs (AP) per shipment | Grid in the shipment | Not built |
| Invoice: bills AR charges to one party | Entry, list, print | Not built |
| EDI: tells a carrier or agent about a confirmed shipment | None | Service wired, no producer yet |

## Proposed rules, to confirm before building

Shipment rules are in [its file](shipment.md). These move to the freight and invoice files when those are written:

1. Only a confirmed shipment can be invoiced.
2. An invoice has one bill-to party and one currency, and bills AR charges only.
3. A charge is on at most one live invoice. While billed it cannot change; voiding the invoice frees it.
4. Each line is rounded to its currency (VND 0, USD 2), so the total equals the sum of the printed lines.
5. An invoice is never edited: void it and make another. Its lines are a copy, so later changes do not alter it.

## Open questions

1. The invoice list shows the B/L number and the customer, which belong to other modules, and no SQL crosses schemas. **Recommended:
   copy both into the invoice when it is made**, like its lines. The list can then search and sort by them, and an old invoice
   keeps the name it was printed with.

## Out of scope

Everything outside the slice until the slice works end to end: accounting ledgers, quotations, air freight, warehouses.
