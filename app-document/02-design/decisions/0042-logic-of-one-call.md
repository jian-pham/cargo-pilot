# 0042. A method of a service can add logic to a save

- **Date:** 2027-01-01
- **Status:** Proposed. Built on the same day because the owner saw this form and asked for it.
- **Adds to:** [ADR 0035](0035-one-way-to-save.md) and [ADR 0039](0039-one-readable-crud.md). Their order of a save stays.

## Context

A service calls `gate.create(steps, body, answers)` in one line. What it writes around that line runs before the record is made or after it is written, never in between, where amounts are known and nothing is saved.
For that it needed a change of the `{Record}Save`, which then counts for every save of the record. The owner wants to write more, and more special, logic in the method itself.

## Decision

`gate.with(steps)` answers a call to which `before`, `check` and `after` are added, and `checkDelete` and `afterDelete` for deleting. It ends with `create`, `update`, `delete` or `saveTable`. `gate.with(action)` does the same for an action and ends with `run`.

1. Each addition runs **after the same step of the record and before the options**. Several of one kind run in the order in which they are written.
2. Nothing can be left out: the checks of the record, the options, the company and the rules run as without it, and what is wrong is told in one answer. Only a step that stops at `isRefused()`, such as the credit limit, waits until the rest is right, as it does today.
3. All is one transaction. The record cannot be changed in `after`.
4. `before`, `check` and `after` never run for a deletion. One call can be shared by several methods, and what makes a second record must not do so when the first is deleted.
5. A call is never changed: each addition answers another one.
6. What every save of a record needs stays in its `{Record}Save`. What companies do differently stays an option.

`RecordGate` itself has the same order and the same code for all: the additions are put around the steps of the record (`AddedSteps`, `AddedTableSteps`, `AddedAction`).

## Rejected

- **Lambdas as more parameters of `create`.** Three functions in a row that look alike, and `answers` is one already.
- **A service that calls the parts of the gate itself**, such as `gate.check(…)` and `gate.write(…)`. One that forgets a part would save without its checks.
- **Additions that run after the options.** They could then replace an amount that an option worked out. Who needs the result of an option can look at it in `check` or `after`.

## Consequences

- Logic in one method does not run when the record is saved another way, such as from a table. That is the point, and a trap: the table in [Backend](../backend.md#save-a-record) says where something belongs. No test can see a wrong choice.
- A new method of `SaveSteps`, `TableSteps` or `RecordAction` must be passed on. `AdditionsTest` fails when one is forgotten.

## State

Built, backend only. Creating a demo order uses it: lines without an amount are left out, and one line must have an amount. The rules are made up.
