# Frontend: structure, tabs and tests

- **Status:** Draft, waiting for the owner. Each part says if it is built.

## Folders of a module

**Planned.** Today the files of a feature lie side by side in one folder.

```text
src/
  common/            no business; imports no module
    api/  auth/  navigation/  grid/
    ui/              shadcn/ui, as its command writes it
    form/            useAppForm and its fields
    components/      our own, made of ui: LocaleSwitch, ThemeSwitch
    art/             logos and drawings
  modules/<module>/  the names of the backend's modules
    screens.ts       the list of its screens
    api/             all that other modules may import
    <feature>/
      screens/       one file per screen
      components/    parts of those screens
      hooks.ts       the only way to the backend
      queries.ts  types.ts  columns.ts
  shell/             frame, menu, tabs; joins the modules
```

- A folder exists only when it has a file. No feature gets empty ones.
- A part used by two features of a module moves up to the module; one used by two modules moves to `api/` of its owner. Only what
  knows no business goes to `common`.
- `pnpm run boundaries:check` refuses a wrong import today. It will also refuse a file in the wrong place.

## The account, in one place

**Planned.** The sign-in page and the menu each draw accounts in their own way. `modules/platform/account` will hold `AccountItem`,
`AccountChooser`, `AccountMenu` and `useAccounts()`, which also follows changes made in another browser tab.

## One component for each purpose

**Partly built.** Buttons, fields, tables and dialogs come from `common/ui`, forms from `useAppForm`, icons from lucide-react.
ESLint refuses a raw `button`, `input`, `select`, `textarea`, `label`, `table`, `dialog`, `form` or `svg` in a screen, and Base UI outside
`common/ui`. The look is set in `app/globals.css` only. Whoever lacks a component adds one there, not in a screen.

## Tabs

| Rule | State |
| --- | --- |
| The address says which tab is active. An open tab stays mounted, so its text survives | Built |
| At most 12 tabs, kept for each account over a reload | Built |
| **A dialog, menu or list belongs to the tab that opened it**, and is hidden with it. shadcn/ui puts them at the end of the page, so they need the tab's element as their container | Planned, before the first dialog |
| Closing a tab, reloading or changing account asks first when something is not saved | Planned |
| Two new records of one kind at once: `PARTNER_new?i=2` | Open, see below |

## Accounts

A signed-out account can be removed from the list at `/login`. **Planned.** Without it, whoever has used ten accounts cannot add
another one.

## Names for automated tests

**Built in the form components, on a branch.** Playwright finds elements by `data-testid`, which no translation or restyling changes.

| Element | Name |
| --- | --- |
| Field of a form | `field-<name>`, such as `field-phone`. Set by `useAppForm` |
| Save button | `action-submit`. Set by `useAppForm` |
| Any other button | `action-<verb>`, such as `action-confirm` |
| Tab | `tab-<address>`, such as `tab-PARTNER_5` |
| Row of a list | `row-<id>` |

- Tests look inside the active tab, because hidden tabs hold the same names.
- Forms come first: each gets a test for saving, for a refused field, and for a user who may only read.
- Logic without a screen, such as addresses, accounts and safe redirects, gets unit tests with Vitest. **Planned.**

## The grid, before freight is built on it

gridnova is proposed in [ADR 0012](decisions/0012-gridnova-data-grid.md). It was tried with 10,000 rows, not yet with what freight needs.
One test page must do all of this first: edit in the cell, paste several rows from Excel, lock single rows, a heading of two
levels, and a row of totals.

## Open questions

1. May a user have two new records of one kind open? **Recommended: yes**, because an entry is often interrupted by another.
2. The form of `{tab}` in the address, `PARTNER_5` and `PARTNER_new`. **Recommended: yes**, see [ADR 0013](decisions/0013-addresses.md).
3. Errors in the words of the backend's `message`, or our own? **Recommended: the backend's**, so a text is written once. Our own
   stay for the case without an answer.
