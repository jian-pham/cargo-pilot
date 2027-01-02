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
| Freight | Three tables, one below the other, and the sums of the last save: see [Freight](#freight) |

All tabs are saved together. A tab with something wrong in it has a red dot, and a save that is refused opens the first such tab. Without the choices of the company, or without the list of charges, there is no form, only a page with "Try again".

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
| `bl.tax`: none, VAT. Vietnam and Mexico start with VAT | A column in account receivable, a sum | Works the tax out |
| `bl.currencies`: own, any | Own: no currency, exchange rate, exchange day and converted amount in the three tables | Own: every line is in the currency of the company. Any: converts |
| `bl.containers-charged`: free, warn, refuse. Follows today | | Looks at lines by container that charge more containers than there are, and speaks at the line that goes over |
| `bl.zero-lines`: free, warn. Follows today | | Looks at lines that come to nothing, also only after converting |
| `bl.fees`: none, port, port and truck. Screen only | The buttons of the two fees | |
| `bl.kind`: all, no original. Follows today | What the list offers, and the kind that a new one starts with | Refuses an original, unless it was one before |
| `bl.delete`: allowed, warned, never. Follows today | Another question, or no button | Refuses to delete |
| `bl.next`: stay, new, list. Screen only | What comes after saving. A tab with a new one starts the next one in the same tab | |
| `bl.parts`: all, short. Screen only | Hides a tab, a table and two sums | |

A number cannot be tried on the screen. The system administrator sets it for the company, in its tab "Logic".

## Break the gate

Asked for by the owner on 2027-01-02: to see that a screen without its settings fails, instead of saving something wrong that somebody must look for by hand. It stands below the options to try, and belongs to one tab.

| Chosen | What must happen |
| --- | --- |
| Works | The form opens and saves |
| The settings do not load | A page with "Try again", no form, no Save |
| An option is missing from the settings (`bl.tax`) | The same |
| The list of charges does not load | The same |
| The screen has old settings | The form allows twice as many packages as the company. Save is refused with `settingsChanged`. "Load the new settings" gets those that count, and then it is saved. Delete is refused the same way |

- Only the answer of a query of the gate is changed, in `bl/demo/faults.ts`. What deals with it is the real screen and the real backend, and the gate itself knows nothing of this.
- "Save past the screen" sends a valid bill without `Seen-Choices`, and shows the answer: `settingsMissing`.
- Below it stands how many bills the database has, and how many before the last try. It is asked after every save of this screen, also a refused one. What the save did is told by its answer, and the number is compared with that: when it does not
  fit, somebody else may have saved or deleted, and the line says so. Without an answer, or with a 5xx, it says that the bill may have been saved. The number says nothing of a stored bill that was changed: that a refused one stays as it was is a
  test of the backend. Another fault starts the line anew, and none can be chosen while something is being saved.

## Freight

The owner asked on 2027-01-02 for the freight of this demo to work like that of the system they know, in steps. Built first: the lines, their amounts, and the buttons that make lines. **Not built: invoices and
printing, which are other screens.** Their buttons are there and say so.

| Table | In the record | Party of a new line | Side |
| --- | --- | --- | --- |
| Account receivable | `charges` | The customer | |
| Debit/Credit, with the agent | `agentCharges` | That of the line above, else the agent | `DEBIT`: the agent owes us. `CREDIT`: we owe the agent. As the line above, else debit |
| Account payable | `costs` | That of the line above, else nobody | |

All three have the same line: `{code, name, party, side, unit, containerType, term, currency, rate, quantity, exchangeRate, exchangeDay, vatPercent, amount, localAmount}`. `side` is only in `agentCharges` and
`vatPercent` only in `charges`; elsewhere they are null. Lines are saved with the bill, and are part of it.

### Worked out by the backend, at each save

- `amount` = `rate` × `quantity`, rounded in the currency of the line. `localAmount` = `amount` × `exchangeRate`, rounded in the currency of the company. The screen leaves both cells of a changed line empty until it is saved.
- A line in the currency of the company has the exchange rate 1 and no day. In another currency both must be filled in.
- `receivable` is the sum of `charges`, `payable` that of `costs`, and `agentBalance` debit less credit, all in the currency of the company. `profit` = `receivable` + `agentBalance` − `payable`. Tax is no profit.
- Rate and quantity are 0 or more. By container, bill, ton and truck the quantity is a whole number. `containerType` belongs to the unit container only: it is asked for there, and refused elsewhere.
- With VAT each line of `charges` must have a percentage. Without, it may be missing.
- An amount above 1,000,000,000,000 is refused, because the sums would not fit in the database.
- A charge that is not for a table is refused there.

### Filled in on the screen, while somebody types

Everything filled in can be changed afterwards. Pasted cells count as typed; a cell that was pasted itself is not filled in again.

| Changed | Fills in |
| --- | --- |
| Charge | Name, rate (selling, agent or buying rate, by the table), VAT percentage, and the unit: the one for containers when the bill has any, else the other. Then as for the unit |
| Unit | Clears the container type. The quantity: of a container the first type that has some left and how many; m³ the volume of the bill; kg its weight; ton whole tons, one that was begun counting as a whole one; revenue ton the larger of tons (3 decimals) and m³; else 1. Empty when the bill does not say its weight or volume, and with the type when no container is left |
| Container type | How many of it are left |
| Currency | Clears the exchange rate and its day, so that no rate of another currency stays |
| Paid by (prepaid, collect), only in account receivable | The party: the customer when prepaid, the agent when collect. Only when it is empty or one of these two: another one was typed, and stays |

*Left* is the number of containers of that type on the bill, less those on other lines of the same table with the same charge and side. Weight and volume are those on the bill, or the sums of the containers when `bl.totals` says so.

A new line copies unit, currency, exchange rate and day from the line above, and its quantity unless that is by container. The first one is by bill, quantity 1, and has no currency yet: where the company takes any, it must be chosen. It is prepaid, and collect in Debit/Credit.

### Buttons

They act on the lines of one table inside the form, where a page button ([ADR 0034](decisions/0034-buttons-are-data.md)) has no place, so the table draws them and options hide them by name; whether ADR 0034 should say so is
open for the owner.

| Button | Does |
| --- | --- |
| Add, Remove | One line |
| Copy to agent | The ticked lines of receivable become debits, those of payable credits. Party: of the last line there, else the agent |
| Copy to local | The ticked credits go to receivable, the debits to payable. Party: of the last line there, else the customer, or nobody in payable |
| Default new | The usual charges of this table that it does not have yet |
| Default by TP | The same for one party: customer or consignee, agent, carrier or agent. Those that this party does not have yet |
| PierPass, Clean truck fee | A line for each type of container with their number, or one by m³ when there are none. By `bl.fees`. The truck fee only in payable |

- A message says how many lines came, which charges were left out because the other table does not have them, and when nothing was ticked or the party is not filled in. Nothing is left out without a word.
- A copy is a line of its own: it does not follow the one it was made from, and starts without amounts.

### Charges

`GET /api/demo-bls/charges`, an enum of the backend, because there is no master data for it: `{code, name, containerUnit, looseUnit, sellRate, agentRate, buyRate, vatPercent, tables, usual, fee}`. Rates are examples, in US dollars.

### What is different from the system it follows, on purpose

- One billing currency, that of the company. There is no table of exchange rates here, so a rate is typed.
- There is no tariff of a partner or port. "Default by TP" takes the usual rates.
- Lines that are not saved yet can be ticked and copied. Nothing is added twice by pressing a button twice, except by copying.
- The backend works out the amounts again, and checks the lines again.
