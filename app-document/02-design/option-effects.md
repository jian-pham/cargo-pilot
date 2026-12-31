# What options do: design

- **Status:** Approved (2026-12-29, by the owner), and built with the demo
- **Decision:** [ADR 0038](decisions/0038-options-act-everywhere.md), after [ADR 0036](decisions/0036-logic-options.md)
- **Builds on:** [Logic options of a company](logic-options.md): who sets them, where they are stored, how they are shown
- **Module:** `common/logic`, `common/saving`; `src/common/logic`; `trial` shows them

## One save, and where an option can act

```text
the screen opens      sheet: hide, label
the user presses Save sheet: require, ask
POST                  OptStep.before   fill in, work out
                      OptStep.check    refuse, or ask first
                      INSERT / UPDATE
                      OptStep.after    a second record, in the same transaction
the answer comes      sheet: after

DELETE                OptStep.checkDelete   refuse, or ask first
                      DELETE
                      OptStep.afterDelete   in the same transaction
```

A record deleted in a table goes through the same two steps.

Which choice counts: that of the record, when it was saved before; else that of the company; else that of its country; else that of the product.

`GET /api/options/choices` gives a signed-in user the choice that counts of every option with named choices, because the screens of every user need them. Numbers, such as a credit limit, are not among them.

## The demo

Three screens in the menu of the development data, **to try options, not a design of an order**. They go with the module `trial`.

| Screen | | Shows |
| --- | --- | --- |
| `ACC_OPR_DFM` | Option demo: form | A form alone |
| `ACC_OPR_DFG` | Option demo: form and grid | A form with a table of lines, saved together |
| `ACC_OPR_DGR` | Option demo: grid | The orders of both, edited cell by cell and saved together |

Beside each stand all options with named choices. Choosing there changes the screen at once, for this user only, until the page is loaded again; the choices of the company stay. A new order is sent with what was tried (`tried`). Only this
demo has that. A saved order keeps the choices it was made with, and its form follows those. In the table the columns follow the choices of now, and a cell can only be edited when its order has that field.

| Option | Form and grid | Before saving | After saving |
| --- | --- | --- | --- |
| `demo.tax`: none, VAT, IVA. Mexico starts with IVA, Vietnam with VAT | Tax number, percentage, sums: shown and named by it | Works the tax out, requires the number | |
| `demo.currency`: own, any | Currency, rate, converted total | Fills in the currency, converts | |
| `demo.place`: city, port | One field in the place of the other | Empties the other, requires the port | |
| `demo.number`: typed, given | Hides the box in the form | Gives the next number | |
| `demo.limit`: saved, asks, refused; `demo.limit-amount` | | Looks at the total | |
| `demo.notify` | | | Backend: a task, a second record |
| `demo.delete`: any, only without tax | | Before deleting: refuses an order with tax | |
| `demo.ask`, screen only | | Screen: another question | |
| `demo.next`, screen only | | | Screen: stays, starts another, goes to the list |
| `demo.columns`, screen only | Grid: all or few columns | | |
| `demo.summary`, screen only | Hides the box with the sums | | |

The percentages and the tax rules are made up.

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

- This is the way for real screens (2026-12-29): every new option starts with it. The bills of ADR 0036 still work the older way and can move to it.

## Not in this version

- A preview of what an option changes, in the tab "Logic" of `/system`.
- Options on the pages of `/system`: they are the same for everybody.
- An option that adds something to a print or to EDI: neither exists yet.
