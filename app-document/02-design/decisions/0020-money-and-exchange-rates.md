# 0020. Money is a decimal with its currency, and a rate is copied into the document

- **Date:** 2026-12-23
- **Status:** Proposed, waiting for the owner. Nothing here is built.

## Context

Freight and invoice bring the first amounts. A `double` cannot hold 0.10 exactly, so sums drift by a cent. An amount
without its currency gets added to one in another currency. A rate that is looked up again later changes an old invoice.

## Decision

1. **An amount is a decimal number and always has its currency.** Never `double` or `float`.

| Where | Form |
| --- | --- |
| Database | `numeric(19,4)` and a `char(3)` currency column of the same row |
| Java | `Money(BigDecimal amount, String currency)` in `common`, the only place that adds and rounds |
| API | `{ "amount": "1234.50", "currency": "USD" }`. The amount is text, as a JavaScript number is a `double` |
| Screen | Written in the reader's language. The browser may preview a total; the backend's is the one that is saved |

2. **Amounts in different currencies are never added.** `Money` refuses it. They are converted first, or shown apart.
3. **The number of decimals belongs to the currency** (VND 0, USD 2, by ISO 4217). A unit price may have four decimals.
4. **Each line is rounded, then the lines are added**, as rule 4 of the [scope](../../01-business/scope.md) proposes. A half is rounded
   away from zero (`HALF_UP`). One method does it.
5. **A rate** is `numeric(19,8)`, has a from-currency, a to-currency, a date and a source, and is never a `double` either.
6. **The rate is copied into the invoice** with its date when the invoice is made. A later change of the rate table does not
   touch it. Which day's rate counts is question 1.
7. A missing rate is refused with an error code. The rate of another day is never taken silently.

## Rejected alternatives

- **Whole numbers in the smallest unit (cents).** Exact too, but unit prices need more decimals than the currency, and each
  reader of the table must know how many decimals each currency has.
- **The `money` type of PostgreSQL.** It has no currency and depends on a server setting.
- **Rounding only the total.** The printed lines then do not add up to the printed total.

## Consequences

- `master` needs a currency table with the decimals, and later a rate table.
- Tax is not designed. It differs by country, and needs its own business file.

## Open questions

1. Which day's rate does an invoice use? **Recommended: the invoice date**, and the user may type another rate, which is
   recorded. The day of departure is the other common choice. On 2026-12-28 the owner chose to try both, as a [logic option](0036-logic-options.md) of a company.
2. Where do rates come from? **Recommended: typed by hand first**, a bank's feed later.
3. Does each tenant have one home currency into which totals are converted for reports? **Recommended: yes**, the currency
   already proposed for the tenant.
