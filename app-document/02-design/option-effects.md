# What options do: design

- **Status:** Approved (2026-12-29, by the owner), and built with the demo
- **Decision:** [ADR 0038](decisions/0038-options-act-everywhere.md), after [ADR 0036](decisions/0036-logic-options.md), extended by [ADR 0039](decisions/0039-one-readable-crud.md)
- **Builds on:** [Logic options of a company](logic-options.md): who sets them, where they are stored, how they are shown
- **Module:** `common/logic`, `common/saving`; `src/common/logic`; `trial` shows them

## One save, and where an option can act

```text
the screen opens      sheet: hide, label. In a ScreenGate also lock, start, offer and the steps of the form (ADR 0040)
the user presses Save sheet: require, ask
POST                  OptStep.when     is this a case for the step? If not, none of the next three
                      OptStep.before   fill in, work out
                      OptStep.check    refuse, or ask first
                      INSERT / UPDATE
                      OptStep.after    a second record, in the same transaction
the answer comes      sheet: after

DELETE                OptStep.when          the same question
                      OptStep.checkDelete   refuse, or ask first
                      DELETE
                      OptStep.afterDelete   in the same transaction

an action, such as    when, before, check, after of the options of that action,
confirm               not of those of the save

GET                   ViewStep.view    another answer, for one record and for each row of a list
```

A record deleted in a table goes through the same steps as one that is deleted alone. How each is written: [Backend](backend.md#add-a-logic-option).

**Which choice counts** (since ADR 0039 the option says it, not the record):

| | New record | Stored record, also when it is only read |
| --- | --- | --- |
| An option that is **kept**, which is usual | That of the company | The one it was made with. The default of the product when the option did not exist then |
| One that follows **today**, `.asOfToday()` | That of the company | That of the company now |

"That of the company" is its own choice, else what is usual in its country, else the product. What calculates an amount is kept, what only allows or refuses follows today (the owner, 2027-01-01).
An option that hides a field is kept as well: a form that was opened before the company chose otherwise would send the field back empty. So AC-6 below is about kept options.

`GET /api/options/choices` gives a signed-in user the choice that counts of every option with named choices, because the screens of every user need them. Numbers, such as a credit limit, are not among them, unless the option is `.shown()` because a field must know its limit. `?program=` leaves only the options of one program.

## The demo

Three screens in the menu of the development data, **to try options, not a design of an order**. They go with the module `trial`.

| Screen | | Shows |
| --- | --- | --- |
| `ACC_OPR_DFM` | Option demo: form | A form alone |
| `ACC_OPR_DFG` | Option demo: form and grid | A form with a table of lines, saved together |
| `ACC_OPR_DGR` | Option demo: grid | The orders of both, edited cell by cell and saved together |

Beside each stand all options with named choices. Choosing there changes the screen at once, for this user only, until the page is loaded again; the choices of the company stay. A new order is sent with what was tried (`tried`). Only this
demo has that. What was tried counts for that order until it is deleted, also of an option that follows today, and the log of the save names it. A saved order keeps the choices of the kept options, and its form follows those. In the table the columns follow the choices of now, and a cell can only be edited when its order has that field.

| Option | Form and grid | Before saving | After saving |
| --- | --- | --- | --- |
| `demo.tax`: none, VAT, IVA. Mexico starts with IVA, Vietnam with VAT | Tax number, percentage, sums: shown and named by it | Works the tax out, requires the number | |
| `demo.currency`: own, any | Currency, rate, converted total | Fills in the currency, converts | |
| `demo.place`: city, port | One field in the place of the other | Empties the other, requires the port | |
| `demo.number`: typed, given | Hides the box in the form | Gives the next number | |
| `demo.foreign`: free, explained. Follows today | | Only for an order in another currency than the company's (`when`): requires a note | |
| `demo.note`: shown, hidden | The note comes back empty when an order is read | Puts the stored note back when none is sent | |
| `demo.limit`: saved, asks, refused; `demo.limit-amount`. Follow today | | Looks at the total of a new order, or one that was raised, and again when the order is confirmed | |
| `demo.notify` | | | Backend: a task, a second record |
| `demo.delete`: any, only without tax. Follows today | | Before deleting: refuses an order with tax | |
| `demo.ask`, screen only | | Screen: another question | |
| `demo.next`, screen only | | | Screen: stays, starts another, goes to the list |
| `demo.columns`, screen only | Grid: all or few columns | | |
| `demo.summary`, screen only | Hides the box with the sums | | |

The percentages and the tax rules are made up.

## Actions of the demo

Three actions on an order, **to try actions, not a design of invoices** ([ADR 0039](decisions/0039-one-readable-crud.md#9-actions-besides-create-update-and-delete)). The rules are made up.

| Action | From | To | Also |
| --- | --- | --- | --- |
| Confirm | Draft | Confirmed | The credit limit is checked |
| Issue | Confirmed | Issued | Gets an invoice number |
| Cancel | Draft, Confirmed, Issued | Cancelled | The order stays |

- An order answers with its `state` (`DRAFT`, `CONFIRMED`, `ISSUED`, `CANCELLED`) and its `invoiceNumber`, null until it is issued.
- An action from another state is refused at `state` with `wrongState`. An issued or cancelled order cannot be changed or deleted, by the form or the table.
- The buttons are data: the functions `confirm-order`, `issue-order` and `cancel-order` on `ACC_OPR_DFM` and `ACC_OPR_DFG`. Calls: [API](api.md).
- `DemoOrderSteps` is the example of [an action](backend.md#add-an-action).

## Acceptance criteria

- **AC-1** Given a company without a choice, then what is usual in its country counts, else the product. Given a choice, then that.
- **AC-2** Given any signed-in user, then the named choices can be read, and no number.
- **AC-3** Given an option that acts before saving, then it fills in or replaces a field, also for a direct call.
- **AC-4** Given an option that checks, then it asks first or refuses at the field.
- **AC-5** Given an option that acts after saving, then its second record is written once, and not at all when the save fails.
- **AC-6** Given a saved record, when the choice changes, then form and table save it with the choices it was made with.
- **AC-7** Given a sheet, then fields, columns and facts are hidden, renamed and required by it, and any other part is hidden, without the screen asking for the option.
- **AC-8** Given an option of the screen, then the question before saving and what follows after it are other ones.
- **AC-9** Given an option that checks a deletion, then the record stays, alone and in a table, and the user is told why.

## Open, for the owner

1. Which options does the first real customer need? The demo proves the places, not the list.
2. While a company [sets up a screen](screen-setup.md) itself, a field can be renamed by it and by an option. Now the option wins. Should the company?

## Decided

- This is the way for real screens (2026-12-29): every new option starts with it. Of the bills of ADR 0036, the credit limit is an `OptStep` since ADR 0039; VAT and the day of the rate still work the older way.

## Not in this version

- A preview of what an option changes, in the tab "Logic" of `/system`.
- Options on the pages of `/system`: they are the same for everybody.
- An option that adds something to a print or to EDI: neither exists yet.
