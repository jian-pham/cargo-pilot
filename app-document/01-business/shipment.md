# Shipment

- **Status:** Draft. Everything here is a proposal until the owner approves it.

## Goal

Operations staff record a sea shipment under one house B/L and confirm it when it is final. Freight and invoice build
on a confirmed shipment.

## Not included

Freight charges, containers, master B/L, consolidation, air, documents, and the content of the EDI message.

## Data

| Field | Rule |
| --- | --- |
| Shipment number | Given by the system, unique in the company |
| House B/L number | Up to 30 characters, unique in the company, needed to confirm |
| Direction | Export or import |
| Shipper, consignee | Active trade partners. The name is copied when confirmed |
| Carrier | Trade partner, optional |
| Port of loading, port of discharge | UN/LOCODE, five characters, must differ |
| Vessel, voyage | Vessel is needed to confirm |
| ETD, ETA | Date and time on the clock of the port ([ADR 0014](../02-design/decisions/0014-time-and-office-time-zone.md)). ETA is not before ETD |

## States and rules

`DRAFT` → `CONFIRMED`. A draft can be incomplete. A confirmed shipment cannot be edited.
Confirming writes one event to the outbox in the same transaction, so a failing EDI service never blocks it (ADR 0004).

## Permissions

| Permission | Roles |
| --- | --- |
| `shipment:read` | All |
| `shipment:write` (save, confirm) | `ADMIN`, `OPERATOR` |

## Acceptance criteria

- **AC-1** Given an operator, when they save a draft without a B/L number, then it is saved and gets a shipment number.
- **AC-2** Given a draft without a B/L number or vessel, when they confirm it, then it is refused and the fields are marked.
- **AC-3** Given a complete draft, when they confirm it, then it is read-only on screen and an update call is refused.
- **AC-4** Given a B/L number already used in the company, when they save, then it is refused. Another company may use it.
- **AC-5** Given an ETA before the ETD, or the same port twice, when they save, then it is refused.
- **AC-6** Given two users with the same draft open, when the second saves, then it is refused as stale.
- **AC-7** Given a confirmation, then exactly one event is written; given a refused one, none.
- **AC-8** Given the broker is down, when they confirm, then it succeeds and the event is sent later.
- **AC-9** Given a viewer, then they can read shipments, see no save or confirm button, and a write call is refused.
- **AC-10** Given the list, when they search by shipment or B/L number, then matching shipments are shown by page.

## Open questions

The owner said on 2026-12-24 that the direction is not chosen: whether the work starts from the bill of lading or from a shipment.
This file assumes a shipment, so nothing of it is approved or built before question 0 is answered.

0. What is the record that everything else hangs on: the bill of lading (master and house) or the shipment?
1. Can a confirmed shipment be reopened? Vessels and dates do change. **Recommended: yes, while it has no live invoice.**
   This would add a state change, a second EDI event and criteria for both.
2. Can a shipment be cancelled? **Recommended: yes, with a reason, and never deleted.**
3. What does the shipment number look like? **Recommended: `SE2612-0001`**, for sea export, year, month, sequence.
4. Ports: a table with a screen, or a fixed list? **Recommended: a seeded table in `master`, no screen yet.** Answered since: [Locations](locations.md) has a screen, approved on 2026-12-24.
