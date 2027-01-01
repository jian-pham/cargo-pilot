# Logic options of a company: design

- **Status:** Approved (2026-12-28, by the owner), and built with the trial bill
- **Decision:** [ADR 0036](decisions/0036-logic-options.md), changed by [ADR 0039](decisions/0039-one-readable-crud.md)
- **Module:** `common/logic` and `common/saving`; `catalog` stores; `platform` shows them to the company; `trial` uses them

## Screens

**System administrator:** `/tenants`, the panel of a tenant, tab "Logic". One field for each option, with its explanation and the programs it reaches. "Default" is a choice of its own, so a company that follows the product is told apart from
one that was set to the same. Saving asks first, as always.

```text
acme   Acme Forwarding                                   x
Details | Database | Subscriptions | Logic
----------------------------------------------------------
How VAT gets into a bill
[ One VAT line                                         v ]
Counts for new bills. A bill keeps the way it was made with.
Used by: Trial bills

A customer above the credit limit
[ Default: not looked at                               v ]
...
                                                    [ Save ]
```

**Company:** the screen "Options", `ADM_SYS_OPT`, has a card "How the system calculates" below its options: every option of a program it bought, with what counts for it. To read only, with `option:read`.

## Data

`catalog.tenant.logic`, `jsonb`: the chosen values by the name of the option, all of them texts, `{"bill.vat": "PER_RATE", "bill.credit-limit": "50000"}`. An option that is not in it follows the product. The version is that of the tenant.

`catalog.tenant.step_orders`, `jsonb`: in which order options run, by the name of the record, `{"demo order": ["demo.currency", "demo.tax"]}` ([ADR 0041](decisions/0041-order-of-options.md)). A record that is not in it has the order of the product.

Each change is a line `CHANGE_LOGIC` in the log of `/system`, before and after. There is no list of versions beside it.

## Which choice counts for a stored record

Since [ADR 0039](decisions/0039-one-readable-crud.md) the option says it. What calculates an amount is kept by the record: `bill.vat` and `bill.rate-date`. What only allows or refuses follows the company of today, `.asOfToday()`: `bill.credit` and `bill.credit-limit`.

The logic of an option that several records use is one class, marked `@OptionLogic`. `VatCalculation`, `RateDate` and `CreditLimit` are marked. `CreditLimit` answers for the bills and for the [demo orders](option-effects.md#the-demo), with an option for each, because what a customer owes in all and what one order may come to are two decisions. `BillCreditStep` and `LimitStep` only say which fields are meant. How to write one: [Backend](backend.md#logic-that-several-records-share).

## Calls

| Call | |
| --- | --- |
| `GET /api/system/tenants/{code}/logic` | `{code, version, options, orders}`. `orders` are `{record, steps}`, `steps` are `{option, needs}` in the order in which they run now |
| `PUT`, the same | `{version, values, orders}`, `values` by name, all that are chosen. One left out follows the product. `orders` by record, the names of its options; without it the orders stay. 400 at `values.{name}` and `orders.{record}`, 409 `staleVersion` |
| `GET /api/options/logic` | `options` of the caller's company, for the programs that its package shows |

An option is `{name, label, help, programs, choices, min, max, initial, value}`. `programs` are names. `choices` are `{value, label}`, and empty for a number, which has `min` and `max`. `value` is null while the product counts. An option whose name this version does not know is not shown, and stays as it is stored when others are changed.

## The trial bill

`ACC_OPR_TRL`, "Trial bills", at `trial-bills`. **For trying the options, not a design of invoices.** Only the development data shows it in the menu and puts it into the packages; elsewhere a system administrator would have to.

| Field | Rule |
| --- | --- |
| Number, customer, day of the bill | Required. The number is unique, the customer an active trade partner |
| Day of departure | Required when the rate of that day counts |
| Currency, exchange rate | The rate is typed, and is 1 in the currency of the company. A rule can fill in an empty currency |
| Lines | 1 to 50: text, amount, VAT percentage. No amount has more decimals than its currency |
| VAT | Typed when VAT is by hand, and refused otherwise |
| Worked out | The day of the rate, the VAT lines, net, VAT, total, and the total in the company's currency |

- Each line is rounded and then added, half away from zero, as [ADR 0020](decisions/0020-money-and-exchange-rates.md) proposes. So one VAT line and one for each percentage give the same total. Amounts are texts in the API, also as proposed there.
- The bill stores the way of VAT and the choice of the day. Both stay when it is changed.
- Credit: the totals of the customer's bills in the company's currency, with this one. It is only looked at when this save raises what the customer owes. Two bills that are saved in the same moment do not see each other; a real check would lock the customer.
- Calls: `GET /api/trial-bills`, `/start`, `/customers`, `/{id}`, `/{id}/history`, `POST`, `PUT /{id}`, with `trial-bill:read` and `trial-bill:write`. `/start` says what counts for a new bill, so that the form knows whether VAT is typed. The browser calculates nothing.
- Lines are one `jsonb` column of the bill. Lines in a table of their own are shown by the [demo orders](decisions/0043-lines-of-a-record.md). **Still not proven** is a save that changes a second record ([ADR 0035](decisions/0035-one-way-to-save.md#order-of-work)).

## Acceptance criteria

- **AC-1** Given a company with a choice, when a bill is saved from the form or by a direct call, then both are calculated that way, and those of another company are not.
- **AC-2** Given a bill, when the choice changes and the bill is saved again, then it is still calculated in its own way, and a new one in the new way.
- **AC-3** Given a value that is no choice, or a number outside its limits, then it is refused at its field.
- **AC-4** Given a changed option, then the log says who, when, before and after.
- **AC-5** Given the administrator of a company, then the choices can be read and there is no way to change them.
- **AC-6** Given "asks first" and a bill above the limit, then the user can go on after a question; given "refused", then not.
- **AC-7** Given a rule that fills in the currency, then the amounts are rounded for that currency.
- **AC-8** Given a stored choice that this version does not know, then a new bill is not saved, and nothing is calculated the default way.

## Not in this version

- Showing the amounts before the first save. The backend could work them out without saving; the form shows them only afterwards.
- A screen for the order of options: it is set by the call only.
- Choices of an office, a role or a user.
- The number of records that a change reaches.
