# 0040. The screens follow what the backend decides about an option

- **Date:** 2027-01-01
- **Status:** Proposed. On 2027-01-02 the owner agreed to point 7, answered questions 4 to 6, and asked for it on the bill of lading of the demo first. That is built, with what it needs of points 1 and 4. The rest is not.
- **Would change:** [ADR 0038](0038-options-act-everywhere.md): how a sheet is typed, what it reaches in a table, and that an action has lines in it too. Its points stay: a screen never asks for an option, the browser helps and the backend decides.
- **Follows:** [ADR 0039](0039-one-readable-crud.md), which left the frontend to a decision of its own.

## Context

The frontend has the sheet of ADR 0038 (`opts.ts`, `OptScreen`, `Opt`), and the buttons of the three actions of the demo. The backend has gone further since. Read in the code on 2027-01-01:

| | What is wrong or missing now | Seen in |
| --- | --- | --- |
| A | **A mistake.** A record made before an option existed is saved with the default of the product, but its form shows the choice of the company. The form then hides or asks for the wrong fields | `OptScreen` puts the choices of the record over those of the company; `LogicOption.keptBy` does not |
| B | A table asks for options after all: five columns compare the choice of their row, and say again what the sheet says already | `madeWith` in `order/columns.tsx` |
| C | A step with a condition (`when`) is not known to the form. That a note is needed for a foreign currency is said only after Save, and after the question | `ForeignStep` |
| D | What an option works out is seen only after saving | `OrderSums`, "sums later" |
| E | `ask` and `after` of a sheet reach saving, not confirm, issue and cancel | `OrderActions.tsx` |
| F | A wrong name in a sheet is found by nothing | ADR 0038, consequences |

### Seen in two forwarding systems

Read on 2027-01-01, as observations about design. In both, a screen asks for its options by name and has an `if` wherever one matters.

| Seen | What it means here |
| --- | --- |
| The options of one bill screen need a file of 500 lines, only to fetch them, give defaults and turn texts into flags. Seven bill screens have such a file each | The shared part reads the sheet. A screen has no such code |
| One limit for dates counts as 180 days, 30 days or no limit when nothing is set, depending on the screen | The default stands in the backend only (A) |
| One option about a locked rate locks it on one screen and leaves it open on its sister, when nothing is set | The same |
| The older of the two makes one call for each option when a screen opens, and works with defaults until they arrive | All choices in one call, before the screen is drawn. Built already |
| An option often **locks** a field, gives a **first value**, **copies** one field to another when that is chosen, or fills a **new row** from the row above | The sheet cannot do this yet: G |
| An option shows or hides a button | The same: G |

So one more gap:

| | What is missing now | Seen in |
| --- | --- | --- |
| G | A sheet cannot lock a field, fill one in while somebody works on the form, or hide a button | `sheet.ts` |

## Decision

### The whole, on one page

```text
the screen opens     GET choices of the company, GET record with the choices that count for it
                     sheet + choices     -> hide, lock, label, require: form, table, facts, buttons, any part in <Opt>
a new record or row  sheet: start, nextRow
a field is chosen    sheet: copy
a row of a table     sheet + choices of that row -> which of its cells can be edited, and which must be filled in
the user types       POST {records}/preview  (after a pause) -> sums, and what is still missing
                     RecordGate.preview: open, before, check. Writes nothing
Save                 sheet: require, ask  -> POST or PUT -> sheet: after
an action            sheet: ask           -> POST {id}/{action} -> sheet: after
```

Two sources, and no third: the **sheet** for what depends on a choice alone, the **preview** for what depends on the record too.

### 1. The backend answers with the choices that count (A)

`gate.choicesOf(steps, record)` gives the choice of every option of the record: the kept one, the default of the product when it had none, that of today for `.asOfToday()`. It goes into `choices` of the answer. The rule of
ADR 0039 then stands in the backend only. The choices of the company are left for new records, and for options that are `onScreen()`.

### 2. A table reads the sheet for each row (B)

```tsx
<CargoListGrid columns={useOrderColumns()} choicesOf={(order) => order.choices} … />
```

- A field that is hidden by the choices of its row cannot be edited there. One that they require is `required` there. `madeWith` goes.
- Which columns there are follows the choices of now, as today.
- `edit.when` of a column stays for facts that are no option, such as an issued order.
- Rows with the same choices share one reading of the sheet.

### 3. A preview, asked of the backend (C, D)

```java
/** What the record would become, and what would be refused or asked. Writes nothing. */
@Transactional(readOnly = true)
public Preview<DemoOrderResponse> preview(Long id, DemoOrderRequest body)
```

```tsx
const preview = usePreview(form, previewOrder);   // src/common/logic
<OrderSums order={preview.record ?? order} />
```

- `gate.preview` runs the same `before` and `check` as a save, and stops there. No second calculation exists, not in the browser either.
- **It runs in a read-only transaction**, so a step that writes, or takes the next number, fails in the first test instead of leaving a trace. Such a step asks `saving.isPreview()`: `NumberStep` is the one of today. It has no line in the log of saves.
- The form asks 400 ms after the last change, and drops an answer that is older than what is typed. When it fails, the last sums are shown as old and saving works as before.
- **What it refuses is not shown in red while somebody still types.** A field that is missing is marked as required. Pressing Save shows it at the field before the question comes.
- Only a form that needs it has it. A record without calculated fields and without `when` has no preview.
- It needs the permission to save, and no key of `@Once`.
- A table has none in this version: its sums are new after Save.

### 4. Actions have lines in the sheet (E)

```ts
'demo.ask': { ON: { ask: 'demoOrder.ask', on: { issue: { ask: 'demoOrder.askIssue' } } } },
```

`on.{action}` has `ask` and `after`, with the meaning they have for saving. `useActionQuestion` in `src/common` completes the question of an action, as `useSaveQuestion` does for saving. Which buttons there are stays data ([ADR 0034](0034-buttons-are-data.md)).

### 5. The names in a sheet are checked (F)

```ts
export const DEMO_OPTS = { … } satisfies OptSheet<keyof Order | keyof BillLine | 'summary', OrderAction>;
```

A typing mistake or a renamed field no longer compiles. A field that exists but is drawn nowhere is still found by a test of the screen only.

### 6. A sheet can also lock and fill in (G)

```ts
'x.rate':    { FINANCE: { lock: ['rate'] } },
'x.shipper': { CUSTOMER: { copy: { customer: 'shipper' } } },
'x.terms':   { PREPAID: { start: { terms: 'PREPAID' } } },
'x.date':    { ABOVE: { nextRow: ['rateDate'] } },
'x.rider':   { NEVER: { hide: ['button.print-rider'] } },
```

| In a sheet | Does |
| --- | --- |
| `lock` | The field or cell is shown and cannot be changed. The `before` of the step puts the right value there, also for a direct call |
| `start` | The first value of a field, in a new record only |
| `copy` | When the first field is changed by the user, the second gets its value. Never when a record is opened. The user can change it afterwards |
| `nextRow` | A new row of a table gets these values from the row above |
| `button.{function}` in `hide` | The button is not drawn. The backend still refuses the action where it is not allowed |

- `start`, `copy` and `nextRow` only save typing: what the user leaves in the field counts. What **must** be so belongs in `before`.
- They move values that are in the form already. A value that must be looked up, such as the salesman of the customer, is not in this version.
- A smallest or largest number, a length and a list to choose from come with the settings (point 7). A limit that needs a calculation, such as days from today, stays in the `check` of the step, with the number in the message.
- How many decimals an amount shows is decided by the backend, which sends it as text.

### 7. One gate around the whole screen: `ScreenGate`

Built on 2027-01-02 for the bill of lading. How to use it: [Frontend](../frontend.md#a-gate-around-the-screen-of-a-record).

It is to a screen what `RecordGate` is to a save: the one way in. Form, tables, buttons, tabs and any other part ask it by their name, and no part fetches settings itself.

**Without settings there is no screen.** They decide what is saved, so a form that was drawn without them lets somebody fill in the wrong thing. Today that is half so: `OptScreen` shows a page with "Try again", while
`FormSettings` (partners and locations) warns and goes on with the fields of the product.

```text
open      beforeLoad    rights, settings, record: one answer. Failed -> page with "Try again", nothing to fill in or press
          afterLoad     new record: first values. Stored record: the choices that count for it
type      change        one field fills another
save      beforeSubmit  what is missing, the question. By button and by shortcut alike
          -> RecordGate before, check, write, after
          afterSubmit   the saved record into the form, message, where to go next, other open tabs
```

One factory makes the gate of one kind of record, as `{Record}Save` does in the backend, and each option is a file of callbacks, as an `OptStep` is:

```ts
// bl/gate.ts
export const blGate = screenGate<Bl, BlValues, BlInput>({
  program: 'ACC_OPR_DBL', write: 'demo-bl:write', path: '/demo-bls', texts: 'demoBl', sheet: BL_OPTS, steps: [partiesStep], titleOf, valuesOf, inputOf, lines, parts,
});

// bl/steps/parties.ts
export const partiesStep = screenStep<BlValues>('bl.parties', { SAME: { afterLoad: same, change: { customer: same } } });
```

```tsx
<ScreenGate of={blGate} screen={screen}>
  {({ form }, rests) => (
    <GateTabs>{{                                                       /* marksTab hides a tab */
      booking: <form.AppField name="packages">…</form.AppField>,       /* hide, lock, require, label, most, least, start, offer: by its name */
      containers: <LineTable name="containers" disabled={rests} />,    /* hides its columns */
    }}</GateTabs>
  )}
</ScreenGate>                                                          /* New, Delete and Save: hide, lock, question */
```

| Rule | Why |
| --- | --- |
| The sheet stays for what can be said in data. A callback is only for what cannot | Data can be checked by the compiler and read at a glance |
| A callback gets the values and gives back the ones that change. It calls nothing and draws nothing | It can be tested without a screen, and cannot end in a circle |
| A callback calculates no amount or tax | There would be two results |
| The settings are frozen while the form is open, and the choices by which it was drawn are sent with the save (`Seen-Choices`). `RecordGate` refuses it when another one counts by now, of an option that its steps read, and the form offers to load the new ones. What was typed stays | Otherwise somebody sees one thing and another is saved |
| The backend checks everything again | The browser can be left out |

The choices are sent and not a version of the settings, because a version also changes with what this record does not read. They are compared for the record that the user saves, not for those that a step saves beside it.

**What is hidden** keeps its stored value and sends it back; what was typed there before it was hidden is dropped. So it is with a hidden column, line by line.

`ScreenGate` takes the place of `OptScreen` and `FormSettings`, so there is one call and one answer instead of two with different habits. Until the other screens are moved, both stay.

### Where the code goes

| Place | What |
| --- | --- |
| `src/common/logic` | Sheet, reading it, `OptScreen`, `Opt`, `usePreview` |
| `src/common/grid` | `choicesOf` of `CargoListGrid` |
| `src/common/components/feedback` | `useActionQuestion` |
| `src/modules/{module}/…/opts.ts` | What the options do on its screens. An option of several modules has lines in the sheet of each |
| A screen | Every field that any company has. No name of an option |

`/system` has no part in it: its pages are the same for every company. Its tab "Logic" stays as it is.

## Rejected alternatives

- **A typed hook for the options of each screen**, `useBillOptions()`. It is what the newer of the two systems does, and tidier than calls in the screen. But each hook has its own defaults, they already disagree, and the screen still has every `if`.
- **`when` in the sheet too**, such as `when: { currency: 'MXN' }`. Quicker, but the condition is then written twice, in two languages, and they drift apart.
- **Calculating in the browser while typing.** The tax would exist twice, and amounts are texts here because numbers of JavaScript are not exact (ADR 0020).
- **The backend sends each screen its fields.** Refused in ADR 0038 already.
- **A call for each question**, one for the sums and one for the credit limit. Each is one more way to the same logic.
- **Saving a draft at every change.** Records that nobody wanted, and numbers used up.

## Consequences

- One more call for each pause in typing. It runs every check, also those that ask the database, such as the credit limit.
- `before` and `check` run more often than a save. A step must not count on running once.
- `RecordGate`, `Saving` and the answers of records with options change once more in the backend.

## Order of work

Each step is finished and tested before the next one, on the three demo screens.

1. Names in a sheet are checked (F). No behaviour changes.
2. The choices that count, from the backend (A), with a test of an order that is older than an option.
3. Cells follow the choices of their row (B). `madeWith` is removed; the E2E test of the table must pass unchanged.
4. `lock`, `start`, `copy`, `nextRow` and buttons (G), with new options of the demo to try them.
5. Questions and what follows for actions (E).
6. `gate.preview` in the backend, with a test that no record, number or log line is left.
7. `usePreview` on both forms of the demo (C, D), with E2E: sums while typing, and the note asked for before the question.
8. `ScreenGate` with its factory (point 7), first on the [bill of lading of the demo](../demo-bill-of-lading.md) (**done on 2027-01-02**, before the steps above, as the owner asked), then on the orders, partners and locations. `OptScreen` and `FormSettings` go.
9. The guides in `frontend.md` and `backend.md`, `option-effects.md` and `AGENTS.md`.

## Open, for the owner

4 to 6 were answered on 2027-01-02: as proposed. Partners and locations still open with the usual fields, until they are moved.

1. Are the sums shown **while typing**, or only after a button "Calculate"? Proposed: while typing.
2. Does a preview also show a **warning**, such as the credit limit, before Save is pressed? Proposed: no, it is asked at Save as now.
3. Is all of G wanted now, or only `lock` and `copy`? Proposed: all, since both systems use each of them.
4. Partners and locations **close their form** when the settings cannot be loaded, where it opens with the usual fields now? Proposed: yes, as the owner described it on 2027-01-02.
5. What happens to the **value of a field that is hidden** later? Proposed: a stored one stays and is sent back unchanged, and one typed in this form is dropped.
6. Is a save **refused when the settings changed** while the form was open? Proposed: only when an option that is kept or checked at saving changed, not for a label or a column.
