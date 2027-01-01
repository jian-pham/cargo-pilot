# 0043. Lines of a record are saved with one shared helper

- **Date:** 2027-01-02
- **Status:** Proposed. Built on the same day at the request of the owner.
- **Adds to:** [ADR 0035](0035-one-way-to-save.md), whose step 4 says "the record and its own lines" and was never proven for lines in a table of their own.

## Context

The saves of thirteen groups of legacy screens were compared with `RecordGate` on 2027-01-02. Nothing in them needs another gate. What comes back on nearly every screen is lines: containers, charges, items, parties.
The gate has no help for them, so each module would write three things by hand:

1. Compare what was sent with what is stored: added, changed, removed.
2. Raise the version of the record. When only a line changes, Hibernate leaves the version of the record alone. Two users who open the same bill and each change a container then overwrite each other, and nobody is told.
3. Show the change of a line in the history of its record.

No record of a module has this fault today: lines are one `jsonb` column of the record, so a changed line changes the record.

## Decision

### When lines get a table

Lines stay `jsonb` while nothing else needs one of them. They get a table as soon as another record points to a line, a query looks for lines, or a line has a state, such as a charge that was invoiced.
What is also edited on a screen of its own is no line but a record, and is saved by its own call of the gate.

### How they are saved

`common` gets three small classes beside the gate, and `BaseEntity` one method. `RecordGate` does not change.

| Part | What it does |
|---|---|
| `RecordLine` | Base of a line: an entity with its place in the list |
| `RecordLines.merge` | Called in `create` and `change`: keeps a line whose id was sent, adds one without an id, removes the rest, puts them in the order that was sent, and calls `touch()` |
| `StoredLines` | Made in `remember`, asked in `check` and `after`: which lines were added, changed (with the old values) and removed |
| `BaseEntity.touch()` | Sets `updatedAt`, so the record is written and its version rises |

```java
public void change(DemoOrder order, DemoOrderRequest body) {
    mapper.update(order, body); // leaves the lines alone
    RecordLines.merge("lines", order, order.getLines(), body.lines(), DemoOrderLine::new, mapper::updateLine);
}

public Object remember(DemoOrder order) {
    return StoredLines.of(order.getLines(), line -> new Values(line.getDescription(), line.getAmount()));
}
// In check and after: compare(saving.record().getLines()) answers added(), changed() and removed().
```

1. The browser sends the id of each line, and never says what was added or changed. An id that is not of this record, or is sent twice, is refused at its line, `lines[2].id`. That answer comes alone: only a faulty client sends such an id. One who has an old record, whose line somebody else deleted, is told that the record was changed.
2. The version rises at **every** save of such a record, also without a change. An option may change a line after `merge`, and a comparison made before that would miss it.
3. An action that changes a line calls `touch()` itself.
4. `StoredLines` keeps a copy of the old values, made by a function of the module: a `record` of the values that count. 100 and 100.00 are the same. The place is not compared. It compares anew each time it is asked, because Hibernate replaces a new line by a copy when it writes.
5. Nobody replaces the list, so it has no setter. To leave a line out, remove it from the list.
6. `writeLines` stays for what needs the id of a new record, such as the link of a new user.

### Mapping

- On the record: `@OneToMany(mappedBy = …, cascade = ALL, orphanRemoval = true)`, `@OrderBy("place")` and `@BatchSize(size = PageLimits.MAX_SIZE)`. With less than `ALL`, adding a line to a stored record fails. Without the batch, a list of 30 records reads the lines 30 times instead of once.
- On the line: `@ManyToOne(fetch = LAZY, optional = false)` to its record. Without it the history cannot tell whose line was deleted. It and the place are `@NotInHistory`.
- A number that must be unique among the lines is checked in `check`. Its constraint is `deferrable initially deferred`, because Hibernate adds rows before it deletes. It is only the last guard: it speaks at the commit, with a general message.

### History

`change_log` gets two columns that may be empty, the kind and the id of the record that a line belongs to, and an index on them. The history of a record then shows its lines, also deleted ones, with one quick query.
In `activity_log`, a call that changes an order and its lines still names the order.

### Proof

The lines of the demo order move from `jsonb` to a table. Its screens look the same, and send the ids of the lines. Orders get a line type of their own, because today they share it with the trial bill.

| | Shown by a test |
|---|---|
| AC-1 | One save adds a line, changes one and removes one. The unchanged line keeps its id. Removing the first of three reports one line only |
| AC-2 | Two users open an order, and each changes only a line. The second is told that the order was changed |
| AC-3 | An id of another order, and an id sent twice, are refused at the line |
| AC-4 | `check` and `after` know which lines were added, changed and removed, with the old values. 100 sent as 100.00 is no change |
| AC-5 | The history of an order has its added, changed and deleted lines, also after the order was deleted. Shown in a test of the backend: orders have no history tab |
| AC-6 | Creating an order with two lines leaves one row in the activity log that names the order |
| AC-7 | The lines of 200 orders, the most that a page or a save of the table has, are read in one query |
| AC-8 | On the screen: changing one line in a form or in the table leaves the ids of the other lines alone |

## Not in this version

- Lines of lines, and a new item that points to a container that is new too.
- Help for a save that changes many other records.
- A message at the field for a number that another **record** has, while a stored one is changed.

## Rejected

- **Delete all lines and write them again.** Short, but ids change at every save, so nothing could point to a line, and the history would show everything as new.
- **The browser says what was added, changed and deleted.** The legacy systems do. A wrong mark then deletes an invoiced charge.
- **The gate compares lines itself.** It would have to know lists, and a record has several kinds. Every save would carry what few need.
- **Raise the version only when a line differs.** See 2 above.
- **A forced increment of Hibernate**, as `ProgramVersions` in the catalog does. It works, but needs the entity manager and so a port in each module. `updatedAt` is there already.

## Consequences

- Saving without a change makes other open screens of the record stale. A trial bill does not behave so (`LogicOptionsOfBillsTest`), because its lines are `jsonb`.
- The gate does not notice an action that forgets `touch()`, nor a line that is changed in `after`. For the record itself it does.
- The migration moves the lines of stored demo orders.

## Answered by the owner

The version rises at every save (2027-01-02): looking for a change costs more, and can miss one.

## State

Built, with the demo orders. The lines of bills stay `jsonb`. No option or step of the product asks `StoredLines` yet: only tests do.
