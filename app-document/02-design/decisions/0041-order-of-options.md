# 0041. The code declares the steps of options, and their order is set for a company

- **Date:** 2027-01-01
- **Status:** Proposed. Built on the same day because the owner asked for it: "backend code only declares the plugins", and the order can be configured.
- **Would change:** [ADR 0038](0038-options-act-everywhere.md) and [ADR 0039](0039-one-readable-crud.md), where the list in `options()` is the order.

## Context

The steps of a record ran in the order of a list in its `{Record}Save`. Whoever adds one must know which step needs which, and nothing says so when the list is wrong: a tax that is worked out before
the currency is known is saved with a wrong amount, without a word. The owner wants the source only to say which steps there are, and the order to be set from outside.

An order that anybody can set makes the same mistake easier, unless the steps say what they need.

## Decision

1. **`options()` declares the steps.** Its order is the default, where nothing was set.
2. **The order is set for each company and record**, by the system administrator, in `catalog.tenant.step_orders`. It belongs to the record, not to a screen: one order is saved the same way from every screen.
   It counts for saves, deletions, reading and actions.
3. **A step says what it needs**: `needs()` names the steps whose results it reads in `when` or `before`, and for a `check` that asks `isRefused()` those that refuse what it cannot work with. Those always run before it, whatever was set.
4. **A wrong order is refused when it is set**, at `orders.{record}`, and says which step must run after which. One that became wrong by a release is put right while it runs.
5. Steps that the order does not name, such as one of a new release, run after the named ones, as they are declared.
6. The application does not start when a step needs one that the record does not have, or two need each other.

Only the order within `before`, `check` and `after` is set. That all of `before` comes before all of `check` stays as it is.

## Rejected

- **An order for each screen.** The same record would be saved with two results.
- **One order for the whole installation**, in a file. Choices are set for a company already, by the same person in the same call.
- **The order as a part of `tenant.logic`.** Its values are texts by the name of an option; a list by the name of a record is something else, and every reader would have to tell them apart.
- **Only the order, without `needs()`.** A mistake would then reach the amounts of a customer without a test before it.
- **Only `needs()`, without an order.** It is enough for right amounts, and was proposed. The owner wants to set the order.

## Consequences

- **A missing `needs()` is found by nobody.** A step that fills in an amount needs a test of the amount.
- Renaming a record (`SaveSteps.name`) or an option needs a migration of `step_orders`.
- A stored record does not keep the order: it is saved again in the order of today.

## State

Built in the backend, with the demo orders. The trial bill has one step, so there is nothing to order. **Not built:** a screen for it. It is set by `PUT /api/system/tenants/{code}/logic`.
