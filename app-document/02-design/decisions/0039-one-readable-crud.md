# 0039. One readable class for create, update, delete and view, and steps with a condition

- **Date:** 2027-01-01
- **Status:** Accepted, 2027-01-01, by the owner, who asked for all of it to be built at once.
- **Would change:** [ADR 0035](0035-one-way-to-save.md) (the name and shape of the frame), [ADR 0036](0036-logic-options.md) (which choice counts for a stored record) and
  [ADR 0038](0038-options-act-everywhere.md) (where an option can act, and in how many places it is written). Their other points stay.
- **Renamed since, 2027-01-01, by the owner:** the class is called `RecordGate` and its variable `gate`: every record passes it, and it says what comes first. Not `Gateway`, which is the
  container in front of the applications. The text below has the name `Crud`.

## Context

The owner wants the frame of saves to be easier to follow, and options to reach further. Today:

- `Saves` is hard to read. The order of one save is spread over `Saves`, `SaveChecks`, `OptSteps` and `SaveWriter`.
- An option acts when a record is saved or deleted, never when it is read.
- Nothing can act on every record of the system.
- Nothing says afterwards which options acted on a save.
- A step always runs, and looks for itself whether the case is its own. Some logic is only for the branches in one country, or for another special case.
- A step belongs to one kind of record. Nothing says how one option acts on several kinds.

The last point is common in the forwarding systems we know. Fifteen of their options that many files mention were read, in 2027-01, as observations about design:

| Seen | What it means here |
| --- | --- |
| Eleven are one piece of logic used by several screens, often on fields with other names | The logic must not know the record |
| Nearly all of them are copied from screen to screen, and most copies no longer agree: another default when nothing is set, another rounding, one test the wrong way round | It is written once |
| Four switch different things on different screens under one name | Those are several options |
| Many act when a field changes, a record is copied or a document is printed, not when it is saved | The logic can be called without a save |

## Decision

### 1. `Saves` becomes `Crud`

One class with `create`, `update`, `delete`, `saveTable` and `view`. It replaces `Saves`: two ways to save would drift apart. Each method shows its whole order from top to bottom:

```java
public <N, E extends BaseEntity> E create(SaveSteps<N, ?, E> steps, N body) {
    var saving = open(steps, body);
    before(steps, saving);   // fill in, calculate, options
    check(steps, saving);    // source, options, company, rules
    write(steps, saving);
    after(steps, saving);    // source, options
    return saving.record();
}
```

The order, the single transaction, the rules and the warnings of ADR 0035 stay as they are. It is called by services and is no web controller.

### 2. A company has one choice for one option

As today. The system administrator sets it once, and every screen, button and import that reaches the decision follows it. A customer above the credit limit is then refused on bookings, bills and invoices alike.
There is no choice for each screen: a form and a table of the same record could then store two amounts.
The choices are in the database (`catalog.tenant.logic`). The list of options stays in the source, because an option without code does nothing.

### 3. A step can have a condition

`OptStep` gets `when`. The step acts only when it answers true:

```java
class WithholdingStep implements OptStep<Invoice, Withholding> {
    public boolean when(Saving<Invoice> saving) { return "MXN".equals(saving.record().getCurrency()); }
    public void before(Withholding choice, Saving<Invoice> saving) {
        switch (choice) {
            case NONE -> { }
            case KEPT_BACK -> …
        }
    }
}
```

| The logic is for | Written as |
| --- | --- |
| One customer, such as CJ | An option that is off, switched on for that company only. Named after what it does |
| Companies of one country | The default of the option: `.in("MX", …)` |
| Any other case, such as one currency or kind of shipment | `when`, asking for a fact of the record |
| Branches in one country | `when` too, **later**: an office has no country yet, and which office counts for a record is not decided |

- `when` asks for a fact, such as a country or a kind of shipment. Never for the name of a company or the code of a branch: the second one that wants the same would need a release.
- It asks the **record**, not the user. Otherwise a colleague elsewhere who corrects an address would change how the record is calculated.
- It is asked once in a save, right before the `before` of its step, and the answer counts for `check` and `after` too. For a deletion it is asked before `checkDelete`.

### 4. An option can act on what is read

A step that also implements `ViewStep` changes the answer, for one record and for each row of a list:

```java
public interface ViewStep<E extends BaseEntity, R, T> {
    R view(T choice, E record, R answer);
}
```

- It changes the answer, never the record.
- It makes no query. What it needs is loaded once for the whole list, by the service.
- The choice is found as for a save: that of the record, else that of the company.

### 5. Steps for the whole system

A `SystemStep` in `common` runs at every create, update and delete of a company's records, without being listed by a module. It knows only what every record has: its kind, its id, who saves it, when and in which office.
It may refuse or note something, and never changes the record. What the catalog saves for `/system` belongs to no company and is left out.

**The first one is a log**, as a trial. One line for each save, in the log of the application:

```text
update demo order 42: demo.tax=VAT ran, demo.limit=OFF ran, demo.withholding=KEPT_BACK skipped
```

The line has the company, the office, the user and the trace id already ([ADR 0017](0017-logging.md)). It holds no values of the record.

### 6. The logic of an option is a class of its own

It takes facts and gives an answer. It knows no record, no screen and no save:

```java
/** The only class that knows the choices about it. */
@Component
class CreditLimit {
    Answer check(CreditAction choice, Long customerId, BigDecimal total) { … }
}

/** Only says which fields of an invoice are meant. */
class InvoiceCreditStep implements OptStep<Invoice, CreditAction> { … }
```

- Each kind of record that needs it has a thin step. A button, an import, a print or an answer to a form that is still being filled in calls the same class directly.
- Logic that only one record uses may stay in its step, as now. It moves out when a second one needs it.
- **Used by several modules**, it stands in the `api` package of the module that owns the decision. `common` holds no business rule. That module lists the option and has its texts.
- What acts differently on two screens is two options.

### 7. Calls go one way

```text
service of a record -> Crud and the steps -> logic of an option -> reads data
```

- The logic never calls `Crud`, a step or the service of a record, and never the logic of another option. A step that needs what another one worked out reads it from the record; `options()` has the order.
- Does the logic need data of a module that uses it, such as what a customer owes? Then its own `api` declares an interface for it, and the other module implements that. The modules then do not depend on each other in a circle.
- **Circles between classes:** Spring refuses to start with one between constructors. A test shall fail earlier, when a call goes the wrong way.
- **Circles while it runs:** saving an invoice saves a booking, which saves an invoice. A return to the same record is refused by its version today, but a chain that always creates new records is stopped by nothing.
  `Crud` remembers which saves are open inside each other. It refuses a record that is being saved already, and a chain deeper than five, and names the chain.

### 8. The option says whether a record keeps its choice

Today the record decides: one that keeps choices follows all its old ones, any other follows the choice of today. One shared option would then count in two ways.

| The option | Which choice counts for a stored record | Example |
| --- | --- | --- |
| Is kept | The one it was made with | How tax is calculated |
| Follows today | The one of the company now | Whether a customer above the limit is refused |

`Crud` fills in the kept choices of a new record from its `options()`, so no module can forget one. Today a forgotten choice silently counts as the default of the product.

### 9. Actions besides create, update and delete

Confirm, issue and cancel change the state of a record. They take the same way, `crud.run(action, id, version)`. An action has its own check, its own change, its own after and its own options.

**A demo comes with it**, on the demo order, to try actions and not as a design of invoices. The rules are made up:

| Action | From | To | Also |
| --- | --- | --- | --- |
| Confirm | Draft | Confirmed | The credit limit is checked |
| Issue | Confirmed | Issued | Gets a number. Its fields cannot be changed any more |
| Cancel | Draft, Confirmed, Issued | Cancelled | The order stays, and nothing can be done with it |

The buttons are data, as [ADR 0034](0034-buttons-are-data.md) says.

## Rejected alternatives

- **A second class beside `Saves`.** A screen that takes the wrong one skips its options, and nobody notices.
- **A shared library of steps that know the records.** Fields differ for each record, so a shared step gets a flag for each of them. Shared is the logic, which knows none (point 6).
- **One generic step for every record with certain facts,** `CreditLimitStep<E extends BaseEntity & HasCredit>`. It was tried and works. But it only helps when something is saved, and every record gets an interface for every option.
- **A choice for each branch.** A second level that somebody must keep up for each branch. A condition on a fact is enough until two branches with the same facts want different things.
- **`if` on the name of a company.** See 3.
- **The log in a table.** It grows with every save, and `change_log` already has what changed. It can move there if the log proves useful.

## Consequences

- The rename touches every service that saves, and the rules in `AGENTS.md`. What users see stays the same, and the existing tests must pass with only the name changed.
- **A field that `view` hides comes back empty from the form.** The `before` of the same step must put the stored value back, or saving would delete it. Each such step needs a test for that.
- Hiding by an option is no protection: the history of changes still shows the value. Who may see something is a [right of a role](../roles-and-controls.md).
- Shared logic reaches many screens with one change. Its test covers every choice, and each step has a short one that it passes on the right fields.
- What must answer while the user types needs a call of its own to the backend. That belongs to the plan of the frontend.
- A `when` that is slow or wrong reaches every save of its record. It makes no query.

## Order of work

The backend first. Each step is finished and tested before the next one.

1. `Saves` becomes `Crud`, without other changes.
2. The guard against circles, and the test for the direction of calls.
3. `when`, and `SystemStep` with the log.
4. Logic as classes of their own, and the option that says whether it is kept. The credit limit is the example: the demo order and the trial bill have one each today, and then share it.
5. Actions, with the three of the demo order.
6. `ViewStep`, tried on the demo order.
7. The buttons of the demo on its screen. What else the frontend needs gets a decision of its own.

## Put off by the owner on 2027-01-01

- A country for each office, and which office counts for a record. Nothing above needs them.

## Answered by the owner on 2027-01-01

1. Which options follow the choice of today? What calculates an amount is kept, what only allows or refuses follows today.
