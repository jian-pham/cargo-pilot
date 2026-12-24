# Frontend: structure, tabs and tests

- **Status:** Approved by the owner on 2026-12-24. Each part says if it is built.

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
    {feature}/index.ts  its pages, for the index in shell/pages.ts
    api/             all that other modules may import
    <feature>/
      screens/       one file per screen
      components/    parts of those screens
      hooks.ts       the only way to the backend
      queries.ts  types.ts  columns.ts
  shell/             frame, menu, what the tabs hold; joins the modules
  system/            /system, for system administrators: imports only common (ADR 0024)
    session/  shell/  password/
    <feature>/       tenants, customers, packages, administrators, log
```

- A folder exists only when it has a file. No feature gets empty ones.
- A part used by two features of a module moves up to the module; one used by two modules moves to `api/` of its owner. Only what
  knows no business goes to `common`.
- `pnpm run boundaries:check` refuses a wrong import today. It will also refuse a file in the wrong place.

## The account, in one place

**Built.** `modules/platform/account` holds `AccountItem`, `AccountChooser`, `AccountMenu` and `useAccounts()`, which also follows
changes made in another browser tab.

The menu of the account names the company and the office, and leads to `PROFILE`: who is signed in, and the language and theme of this
browser. It is a screen for every signed-in user, so the backend has no program for it. Changing the password there waits for its call.

## One component for each purpose

**Built.** Buttons, fields, tables and dialogs come from `common/ui`, forms from `useAppForm`, icons from lucide-react.
ESLint refuses a raw `button`, `input`, `select`, `textarea`, `label`, `table`, `dialog`, `form` or `svg` in a screen, and Base UI outside
`common/ui`. The look is set in `app/globals.css` only. Whoever lacks a component adds one there, not in a screen.

## Tabs

The same on both sites: `common/tabs/TabHost.tsx`, which gets the screens from `shell/TenantTabs.tsx` or `system/shell/SystemTabs.tsx`.

| Rule | State |
| --- | --- |
| The address says which tab is active. An open tab stays mounted, so its text survives | Built |
| At most 10 tabs on each site, asked for by the owner on 2026-12-24, kept for each account over a reload. One more is refused with a message, and the user stays where they are | Built |
| The same screen can be open more than once: "Duplicate" in the menu of a tab. The copy is named "Customers (2)" and has its own search, record and text. The menu at the side never makes a copy | Built |
| **A dialog, menu or list belongs to the tab that opened it**, and is hidden with it. An open dialog leaves the menu and the other tabs usable; a question that must be answered blocks the page, and waits while its tab is hidden | Built |
| Closing a tab, reloading, signing out, or changing account or language asks first when something is not saved. Every form reports itself through `Frame` | Built |
| Tabs change places by dragging, or with Ctrl+Shift+Left and Right on the tab. The order survives a reload | Built |
| The right button on a tab: refresh, duplicate, close, close the others, those to the left, those to the right, or all. One question for all tabs with unsaved text | Built |
| Refresh loads the data of that tab's screen again and draws it anew. The other tabs are not touched | Built |
| Two new records of one kind at once: `ADM_ORG_ROL_new?i=2`. "New" leads back to an open new record as long as nothing is typed in it | Built |

## Menu

**Built.** A side menu with a row for each area, which opens a panel with a column for each group: [Menu](menu.md).

## Accounts

**Built.** A signed-out account can be removed from the list at `/login`. Whoever has ten accounts is told to do that.

## Names for automated tests

**Built.** Playwright finds elements by `data-testid`, which no translation or restyling changes.

| Element | Name |
| --- | --- |
| Field of a form | `field-<name>`, such as `field-phone`. Set by `useAppForm` |
| Save button | `action-submit`. Set by `useAppForm` |
| Any other button | `action-<verb>`, such as `action-confirm` |
| Tab | `tab-<address>`, such as `tab-ADM_ORG_ROL_5` |
| Panel of a record, and a tab in it | `record-panel`, `view-<part>`, such as `view-history` |
| Page instead of a screen, or of a record | `not-built`, `screen-missing`, `screen-forbidden`, `record-missing`, `record-forbidden` |
| Status of a refusal | `status-code` |
| Row of a list | gridnova's own `data-row-id="<key>"` |
| Icon of a menu area, and a screen in the menu | `area-<code>`, `menu-<code>` |

- Tests look inside the active tab, because hidden tabs hold the same names.
- Forms come first: each gets a test for saving, for a refused field, and for a user who may only read.
- Logic without a screen, such as addresses, accounts and safe redirects, gets unit tests with Vitest. **Planned.**

## The grid, before freight is built on it

gridnova is decided in [ADR 0012](decisions/0012-gridnova-data-grid.md). On 2026-12-23 the page `FREIGHT_TRIAL` and its tests showed, in
Chromium:

| Need | Result |
| --- | --- |
| Edit in the cell | Works |
| Lock single rows | Works, also against a paste over them |
| A heading of two levels, a row of totals | Works |
| Paste several rows from Excel | Works with text in Excel's form; not tried with Excel itself. Lines below the last row were **dropped without a word**, so the screen adds empty rows first. The locked row's own line is still lost silently |

Not tried: saving to the backend, amounts as text (ADR 0020), undoing a paste, other browsers. A screen with the grid loads 264 KB more, once.

## Answered by the owner on 2026-12-23

1. A user may have two new records of one kind open.
2. The form of `{tab}` in the address is `MDM_CMP_PTN_5` and `MDM_CMP_PTN_new` ([ADR 0013](decisions/0013-addresses.md)).
3. Both sides have texts of errors: a refusal shows the backend's `message`, and the frontend has its own for what never
   reached the backend, such as no answer.
