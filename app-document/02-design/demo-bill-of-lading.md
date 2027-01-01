# Option demo: a bill of lading

- **Status:** Proposed. Built on 2027-01-02, before approval, because the owner asked for a screen like that of a bill of lading.
- **Screen:** `ACC_OPR_DBL`, "Option demo: bill of lading", at `option-demo-bl`, beside the three smaller [screens of the demo](option-effects.md#the-demo)

It shows that options work on a large screen with tabs and several tables. **It is no design of a bill of lading or a shipment**: what the product is built around is not decided. Parties, ports and
vessels are plain text and point to no other record. There is no printing, no status, no filing with customs and no link between a master and its house bills.

## Screen

The list opens each bill in a tab of its own ([ADR 0026](decisions/0026-where-a-record-opens.md)). Its page has the options to try, folded away, then the numbers, then four tabs:

| Tab | Holds |
| --- | --- |
| Booking & B/L | Three columns: parties, vessel and route, cargo and document. Two or one where it is narrow |
| Containers | A table of containers |
| Marks & description | Two long texts |
| Freight | A table of what the customer is charged, one of costs, and the sums of the last save |

All tabs are saved together. A tab with something wrong in it has a red dot, and a save that is refused opens the first such tab. Without the choices of the company there is no form, only a page with "Try again".

It is the first screen with a `ScreenGate` ([ADR 0040](decisions/0040-options-on-screens.md), point 7; [how it works](frontend.md#a-gate-around-the-screen-of-a-record)).

## Options

Tried for one bill, as on the other screens of the demo. A saved one keeps its choices, except of those that follow today.

| Option | On the screen | When saving |
| --- | --- | --- |
| `bl.number`: typed, given | Hides the box | Gives the next number |
| `bl.parties`: typed, filled, same | Filled: an empty shipper follows the customer while that is typed, an empty notify party the consignee. Same: the shipper is locked and always the customer | The same again |
| `bl.customs`: free, complete. Follows today | Requires consignee, port of discharge and commodity | Checks the same again |
| `bl.dates`: free, warn, refuse, with the number `bl.days`. Follow today | | Looks at a departure or arrival that is new or was changed |
| `bl.totals`: typed, containers | Shows sums in the place of three boxes | Adds the containers up |
| `bl.most-packages`: a number, 1,000 to start with. Follows today | The limit of the box | The same again, also of what was added up |
| `bl.tax`: none, VAT. Vietnam and Mexico start with VAT | A column in the charges, a sum | Works the tax out |
| `bl.kind`: all, no original. Follows today | What the list offers, and the kind that a new one starts with | Refuses an original, unless it was one before |
| `bl.delete`: allowed, warned, never. Follows today | Another question, or no button | Refuses to delete |
| `bl.next`: stay, new, list. Screen only | What comes after saving. A tab with a new one starts the next one in the same tab | |
| `bl.parts`: all, short. Screen only | Hides a tab, a table and two sums | |

A number cannot be tried on the screen. The system administrator sets it for the company, in its tab "Logic".
