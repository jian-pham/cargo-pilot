# 0038. An option can act anywhere: on screens, before a save and after it

- **Date:** 2026-12-29
- **Status:** Accepted, 2026-12-29. The owner asked that options be flexible, "in the frontend, the backend, before an action, after an action, on a form, on a grid, on any shared component", found
  [ADR 0036](0036-logic-options.md) too hard, agreed to defaults by country, and asked for a demo of it.
  They approved this decision and its [design](../option-effects.md) the same day, after the demo was built.
- **Changes:** points 2 and 5 of ADR 0036. The others stay: named choices, set by the system administrator, kept by the record, never silently the default.
- **Changed by [ADR 0039](0039-one-readable-crud.md), 2027-01-01:** an option also acts on what is read (`ViewStep`) and in an action such as confirm, and its step may have a condition (`when`). Of point 1: several records may share an option. Its logic is then one class, and each record has
  a thin step. Of point 4: an option of the backend may also follow the choice of today instead of being kept.

## Context

ADR 0036 let an option do one thing: calculate, in one class of the backend. A wish of a country is never only that. Mexico means another tax, and with it another label of the tax number, a column more in the lines, and a
field that must be filled in. With ADR 0036 that would be one option for the tax, and settings of the company beside it for the screen, which nobody keeps in step.

The forwarding systems we know do let one option act anywhere, and that part is right. What made them expensive is that the `if` about it stands in dozens of files. So an option may act everywhere, but what it does is written down in
two places only.

## Decision

1. **One option, at most two places.** What it does when a record is saved: one class in the backend, an `OptStep`, with `before`, `check` and `after`, and `checkDelete` and `afterDelete` for deleting (added 2026-12-31). What it changes on the screens: its lines in the sheet of the module, `opts.ts`.
2. **Screens do not ask for an option.** A form draws every field that any company has, a table every column. The shared parts read the sheet: they hide, rename and require by the name of the field.
3. **The browser helps, the backend decides.** What a sheet requires is checked again by the `OptStep`. A direct call or an import cannot go around an option.
4. **An option that changes only the screen is allowed**, marked with `onScreen()`. It has no class, and no record keeps it.
5. **Defaults by country**: the choice of the company counts, else what is usual in its country, else the product. A new company in Mexico starts with the tax of Mexico, and nobody sets twenty options.
6. **What a company only likes to see otherwise stays a [setting of the company](../settings.md)**: the order of columns, a field it never uses, another name. An option is for what belongs together and for what the backend must know.

## How it looks in code

The option, with its choices:

```java
public static final LogicOption<DemoPlace> PLACE = LogicOption.choice("demo.place", DemoPlace.CITY, SCREENS);
public static final LogicOption<DemoTax> TAX = LogicOption.choice("demo.tax", DemoTax.NONE, SCREENS).in("MX", DemoTax.IVA).in("VN", DemoTax.VAT);
```

The backend, one class, listed in `options()` of the `{Record}Save`:

```java
class PlaceStep implements OptStep<DemoOrder, DemoPlace> {
    public void before(DemoPlace choice, Saving<DemoOrder> saving) { … }   // fill in, work out
    public void check(DemoPlace choice, Saving<DemoOrder> saving) { … }    // refuse, or ask
    public void after(DemoPlace choice, Saving<DemoOrder> saving) { … }    // a second record, in the same transaction
}
```

The screens, a few lines:

```ts
'demo.place': { CITY: { hide: ['port'] }, PORT: { hide: ['city'], require: ['port'] } },
```

| In a sheet | Does | By |
| --- | --- | --- |
| `hide` | Takes away a field, a column, a fact, or any part inside `<Opt name>` | Every input of a form, `CargoListGrid`, `CargoDataGrid`, `DetailList`, `Opt` |
| `require` | A field must be filled in before anything is sent | `form.Frame` |
| `label` | Another name | The same as `hide`, but for `Opt` |
| `ask` | Another question before saving | `form.Frame`, `useTableEditing` |
| `after` | What the screen does after saving, a word that the screen knows | The screen |

`port` means the field, the column and the fact. `form.port` and `grid.port` mean only one of them.

## Rejected alternatives

- **`useOption('demo.place')` and an `if` where it is needed.** The shortest to write, and what the older systems have: after some years nobody can say what an option does. `useOpts` is for the two or three places that a sheet cannot reach.
- **Only the backend, which sends each screen its fields.** Then every screen is a description that somebody has to interpret, and what a form can do ends where the description does.
- **Two mechanisms, one for logic and one for display.** This was the first proposal, and the owner refused it: one wish then needs both, set in two places.
- **Everything a setting of the company.** It could then hide the tax number and still owe the tax.

## Consequences

- What an option does is read in one class and in a few lines of one sheet. `scripts/spec-check.mjs` fails when a sheet names an option or a choice that does not exist, or when an option of the screen is in no sheet.
- **A name in a sheet that no field has is not found by any check.** Only a test of the screen shows it.
- Two options can hide the same field. Hiding wins, so there is no order to know. When two rename one field, the later one in the sheet wins.
- A field that an option can require has no `required` of its own in the form. Otherwise it would also be asked for while it is hidden.
- Whoever adds a field gives it a name that means the same in the form and in the table.
