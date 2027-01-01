# 0035. Every record is saved the same way, with a before and an after

- **Date:** 2026-12-27
- **Status:** Accepted, 2026-12-27. The owner asked for one base for every save, with logic before and after it, and approved this with the recommended answers.
- **Changed by [ADR 0039](0039-one-readable-crud.md), 2027-01-01:** the class is called `RecordGate` (first `Crud`) and `saves.change` is `gate.update`; the text below has the old names. A save that comes back to a record that is being saved is refused before that record is read, and so are more than five
  saves inside each other. A step may have a condition, steps of the whole system run at every save, and actions take the same way with `gate.run`. The order, the one transaction, the rules and the warnings stay.

## Context

Today each service saves in its own way. Partners and locations check the version, copy the values and write. Users add locks and rights. Customers have a second way for a
whole table. That is fine for a few screens, but logic that is switched on without a release needs one place where it always runs.

The legacy system shows where the other road ends. Saving one bill of lading is one long method that also changes bookings, invoices, other bills and statistics. Each wish of a customer became
another `if` in the middle of it, and many checks run in the browser only.

## Decision

**One class in `common` saves every business record. A module says only what is special about its record.**

| Step | What happens | Who adds to it |
| --- | --- | --- |
| 1. Open | Find the record, lock it when needed, check its version | Source |
| 2. **Before: fill in** | Copy what was sent into the record, calculate, fill in what is empty | Source, then rules |
| 2b. **Before: calculate** | Work out what follows from the fields, with what the rules filled in ([ADR 0036](0036-logic-options.md)) | Source only |
| 3. **Before: check** | Collect everything that is wrong, and answer it at once | Source, then rules |
| 4. Write | The record and its own lines | Source only |
| 5. **After** | Tell others what happened | Source, later also actions chosen on a screen |

Steps 1 to 5 are one transaction: either all of it is saved, or nothing.

```mermaid
flowchart LR
    open[1 Open] --> fill[2 Fill in] --> check[3 Check] --> write[4 Write] --> after[5 After]
    check -- something is wrong --> none[Nothing is saved]
    after -. outbox, after the commit .-> others[Mail, EDI, accounting]
    rules[(Rules set on a screen)] -.-> fill
    rules -.-> check
```

### What keeps it from becoming a knot

1. **The order is fixed.** A module fills in the steps; it cannot leave one out or change the order.
2. **Rules never write.** They fill in a field of the record at hand, refuse, or warn. They reach no other record.
3. **A rule comes after the source and cannot undo it.** What the source refuses stays refused, and a field that the source calculates cannot be filled in by a rule.
4. **After never changes the record again.** It has been checked already, and that change would not be.
5. **After touches another record only through that record's own save**, called through the `api` of its module, so its rules count too. A save that comes back to a record that is
   being saved is refused, which ends a circle.
6. **What leaves the application goes through the outbox** ([ADR 0004](0004-outbox-and-edi-service.md)). A mail server that is down does not stop a save, and nothing is sent about a save that failed.
7. **A value has one home.** A house bill reads what belongs to its master, instead of getting a copy that must be kept equal. A copy is made only when it must *not* change later, as on an invoice.
8. **A wish of one customer is a rule or a named setting**, never an `if` with their name.

### A warning

A rule warns, or the source does with `saving.warn`. Nothing is saved, and the answer is a `Problem` that lists the warnings. The screen asks, and sends the same call again with the ids of the warnings that the user accepted. A new warning is
asked again. A call without a person, such as an import, is refused in the same way, unless it accepts them by id.

### One record and a whole table

Both take the same way. A table ([ADR 0030](0030-a-table-is-saved-as-a-whole.md)) goes through steps 1 to 3 for **every** row before the first one is written, so one answer names every wrong row. A single record is a table with
one row. Deleting has its own check and its own after, in the same frame.

## How it looks in code

`Saves`, `SaveSteps`, `TableSteps` and `Saving` are in `common/saving`. All that is special about a partner:

```java
@Component
class TradePartnerSave implements SaveSteps<PartnerRequest, PartnerRequest, TradePartner> {
    // the constructor
    public String name() { return "trade partner"; }
    public TradePartnerRepository repository() { return repository; }
    public TradePartner create(PartnerRequest body) { return mapper.toEntity(body); }
    public void change(TradePartner partner, PartnerRequest body) { mapper.update(partner, body); }
    // check, writeLines and after when there is something to do; find when the record must be locked
}

// and its service
@Transactional
public PartnerResponse update(long id, PartnerRequest body) {
    return mapper.toResponse(saves.change(steps, id, body.version(), body));
}
```

- `Saving` holds the record and what is wrong so far. It also has the declared fields **as they were before**, for the rules, and what the steps themselves `remember` of the stored record, for their check and their after.
- A whole table: `saves.saveTable(steps, new TableChanges<>(added, changed, deleted))`, with `TableSteps`. That adds `checkTable` for what only the rows together show.
  What a step refuses is said at its row, also when it is thrown, and the other rows are still checked. A row that is not there or is sent twice is `changed[3].id` or `deleted[3].code` with `invalid`.
  An old version is only said when nothing is wrong, for all rows at once.
- Deleting one record: `saves.delete(steps, id, version)`. Alone or in a table, it runs `checkDelete` and `afterDelete` of the steps and of their options. Rules have no say: they are about what a record becomes.
- Steps are a component. Those that must know something of the call, such as who asks or which list it is, are made by the service for that call: `UserSave` and `ChoiceSave`.
- The service still opens the transaction, because the catalog has another database than the companies. The frame refuses to run without one.
- History stays with Hibernate ([ADR 0019](0019-history-of-changes.md)), and `Idempotency-Key` ([ADR 0023](0023-saving-twice.md)) is checked before step 1, around the service.
- `common` knows the steps and no rule of the business ([ADR 0005](0005-modular-monolith.md)). It asks for the rules through an interface, as it does for settings.
- `ModuleBoundariesTest` fails when a class outside its list writes with a repository. It does not see a record that is changed in a transaction and never saved by name.

## Examples

| | Partner | Master bill, later |
| --- | --- | --- |
| Fill in | Spaces off the text. Rule: the country of the office when empty | Number of the file, posting date |
| Check | The code is free. Rule: an active partner has a tax id | Not blocked by accounting, arrival after departure. Rule: warn above the credit limit |
| Write | The partner | The bill, its parties and containers |
| After | Nothing | The booking gets its new state through the save of bookings; an event for EDI |

The second column shows the shape only. How bills and shipments work is not decided.

## State

**Built:** the frame for one record, with partners and locations on it. [Rules and warnings](../logic.md) on partners, with the values from before. A change to the record in step 5 is noticed by its version, and the whole save is refused. That also ends a circle of saves.
A location now names all its wrong fields at once instead of the first.
The frame for a whole table, with its deleting: customers, and [choices](../choice-lists.md#saving-a-list), the only ones that delete. Customers prove that it works on the catalog too, and have an "after": the line in the log of `/system`.
Suspending and activating a customer is a save of its state; its companies are suspended by the service, not yet by a save of their own. Users and offices of a company: the link of a new user is made in step 4, and the sessions of one who becomes inactive end in step 5.
The frame itself checks that a record gets only a choice which its list offers.

**Lines in a table of their own**, such as containers: since 2027-01-02, with the demo orders ([ADR 0043](0043-lines-of-a-record.md)).

**Not built:** no `afterDelete` has anything to do yet: only tests run it. The browser cannot accept a warning about deleting yet, so an option there refuses.
Administrators, packages and roles, since 2026-12-28. The link of a new administrator is made in step 4, as that of a user. A role is deleted through the frame since 2026-12-31; its call names no version, so it goes as it is then.
**Not moved: programs.** The frame finds a row by its id and version. A row of that table is found by its code, which the same save may change, two programs may change codes with each other, and a
row may be of a program that is only reserved and not stored yet. Bending the frame for this one table would make it harder for all others.
**Still saved the older way:** what the list in `ModuleBoundariesTest` calls undecided.
**Rules in a table** count for every row, but no table declares fields yet, so only a test proves it. Users and offices take no rules on purpose ([Logic](../logic.md#not-in-this-version)).

## Order of work

1. The frame, with partners and locations on it. What users see stays the same, and the existing tests must pass unchanged.
2. Rules on partners ([Logic without a release](../../01-business/logic-without-release.md)).
3. Customers, for the whole table, then users and offices.
4. **Before many business screens: one small bill with lines, a second record that it changes, and an amount.** Partners prove that rules can be plugged in. They do not prove steps 4 and 5.
   What does not fit is changed here, while few screens stand on it.

## Rejected alternatives

- **A base class that every service extends.** Any service could override any part, and soon each base method has a flag for one child. It also mixes reading and saving. Here the frame calls the module,
  and the module has nothing to override but its steps.
- **Before and after as events of Hibernate.** They run while it writes: too late to ask the user, and once for each table instead of once for each save.
- **Annotations or aspects around `save`.** The order is then nowhere to be read, and a call inside the same class goes past them.
- **A workflow engine.** Made for steps that take days and wait for people. A save takes milliseconds.
- **Rules in the browser.** Quick to answer, but a direct call and an import go past them. The browser may show a rule early; the backend decides.
- **Each service as it is, with a call to the rules in it.** Somebody forgets it, and nobody notices.

## Consequences

- One more thing to learn before writing a save, and a mistake in the frame reaches every screen. It needs the best tests of all, and stays small.
- A record that cannot even be made from what was sent, such as a user with an unknown role, is still refused in step 2, alone and not together with the other mistakes.
- A check that asks the database makes Hibernate write the changed record earlier than step 4. It is rolled back when refused, but a broken constraint then answers first. Checks that
  ask for the same record have to be written with that in mind. So the rights of whoever changes a user are asked in step 2, before the new roles are in the record: otherwise people who change their own
  user could give themselves any role.
- A long chain of "after" makes one long transaction with many locks. What can wait goes through the outbox instead.

## Answered by the owner on 2026-12-27

1. A rule set on a screen does not act after a save yet. The step is there, but nothing sends mail today, and nothing but EDI reads the outbox. The first action
   comes with the first real case.
2. Actions such as "confirm" or "issue an invoice" take the same way, with their own before and after, because most rules of a business screen belong to them. Built with
   the first such action.
