# Frontend: structure, tabs and tests

- **Status:** Approved by the owner on 2026-12-24. Each part says if it is built.

## Folders of a module

**Built** in `src/modules` and `src/system`.

```text
src/
  common/            no business; imports no module
    api/  auth/  navigation/
    grid/            what a screen imports; list/, editing/ and gridnova/ are its inside
    ui/              shadcn/ui, as its command writes it
    form/            useAppForm and what a screen imports; inputs/ and frame/ are its inside
    menu/            the menu; editor/ is the inside of its editor
    components/      our own, made of ui, by job: record/  feedback/  account/  preferences/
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
- A folder with too many files to take in at a glance is divided by job, asked for by the owner on 2026-12-29. In `common/grid` and
  `common/form`, what screens import stays at the top and the rest goes in a folder below; no screen imports from there.
  A large feature is divided in the same way: `system/programs` has `buttons/` and `rules/`, each with its own `components/`.
- A part used by two features of a module moves up to the module; one used by two modules moves to `api/` of its owner. Only what
  knows no business goes to `common`.
- **A large feature goes by what it is about, and not by what kind of file it has**, chosen by the owner on 2027-01-03 over the ports and adapters of the backend
  ([ADR 0037](decisions/0037-ports-and-adapters.md)): the rules are in the backend, so a domain here would be nearly empty. **Built** for `trial/bl` only; the others stay as above until they are moved.

  ```text
  bl/
    index.ts  gate.ts  types.ts  queries.ts  hooks.ts
    options/    opts.ts, steps/: what options do on the screen
    list/       the list and its columns
    form/       the form, its tabs, values.ts
    freight/    the tab of freight: its tables, their buttons, and what fills in a line
    demo/       only to try options and to break the gate
  ```

  What calculates or fills in stays in files without React, and a component calls the backend only through `hooks.ts`.
- `pnpm run boundaries:check` refuses a wrong import today. It will also refuse a file in the wrong place.

## The account, in one place

**Built.** `modules/platform/account` holds `AccountItem`, `AccountChooser`, `AccountMenu` and `useAccounts()`, which also follows
changes made in another browser tab.

The menu of the account names the company and the office, and leads to `PROFILE`: who is signed in, the language and theme of this
browser, and whether things move. It is a screen for every signed-in user, so the backend has no program for it. Changing the password there waits for its call.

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
| **A dialog, menu or list belongs to the tab that opened it**, and is hidden with it. It covers that tab only, also when it is a question: see [below](#popups-stay-in-their-tab) | Built |
| Closing a tab, reloading, signing out, or changing account or language asks first when something is not saved. Every form reports itself through `Frame` | Built |
| Tabs change places by dragging, or with Ctrl+Shift+Left and Right on the tab. The order survives a reload | Built |
| The right button on a tab: refresh, duplicate, close, close the others, those to the left, those to the right, or all. One question for all tabs with unsaved text, in the first of them or in the one that is shown | Built |
| Refresh starts the tab over, as if it was just opened: search, filters, page, open record and typed text go, and everything its screen is drawn from is loaded again: what it asks for itself, the names, columns and fields of the company, and the rights and buttons that were set for the program (`around` of `TabSite`), with them the menu. What is just being saved arrives first. When the rights and buttons cannot be loaded, the tab says so and shows the old ones. It stays the same record or copy. The other tabs keep their screen and text | Built |
| The screen of a tab fades in within 200 ms when it is shown, and the line above its name grows ([Animations](#animations)) | Built |
| Two new records of one kind at once: `ADM_ORG_ROL_new?i=2`. "New" leads back to an open new record as long as nothing is typed in it | Built |

### Going to another tab stays quick

**Built**, on both sites. Going to another tab draws the strip's two tabs that change, and no screen: with nine tabs open all nine were drawn again, which took most of a second on the
development server. What keeps it so:

- `TabBody` draws a screen again only when its own tab changed. So `draw` of a `TabSite` stays the same function, and a tab that did not change the same object. A screen must not count on being
  drawn again when the address changes; what it needs from outside, it follows with a hook.
- `useTabPlace()` says in which tab a component stands and stays the same. `useTab()` adds `active`, and whatever calls it is drawn again at each change of tab: only for what looks different or
  loads something then, never in a button or a field. Whoever needs it only at the moment of a key or an answer asks `isActive()`.

### Animations

**Built**, on both sites. They are `tw-animate-css` and transitions of CSS; there is no library for them in JavaScript.

- **Each user switches them off for themselves**, with "Animations" in the menu of the account, and for a company's user also in `PROFILE`. It works at once and is
  [kept with the account](settings.md#what-users-set-for-the-whole-application).
- Off means all of them: tabs, panels, dialogs, menus and the tables. What says that something is still loading goes on turning.
- `NoAnimations`, which the frame of each site draws only for those users, does it with one rule for the whole page. A component does nothing for it.
- Where the device asks for less motion, the tabs, the record panel and the tables do not move either, whatever the user chose.

### Popups stay in their tab

**Built**, on both sites. The owner's rule of 2026-12-25: each tab is a page with actions of its own, so a popup never stops the user from going to another tab.

- A dialog, a sheet and a question (`ConfirmDialog`) cover the tab that opened them. The menu, the strip of tabs and the other tabs stay usable.
- Whoever goes to another tab and comes back finds the popup as it was left, with what was typed in it. Each tab can have its own at the same time, and answering one changes nothing in another.
- The question before a tab is closed or refreshed stands in the tab that it is about. Asked from elsewhere, it opens that tab first. If text was typed in another of the tabs to be closed meanwhile, it asks again.
- The keys of the application, such as those for the next tab, go on while a question is open in a tab ([Shortcuts](shortcuts.md)).
- **What belongs to no tab covers the page**: the question before signing out, which ends all tabs, and the list of shortcuts.
- Nothing has to be done for this in a screen: `common/ui` finds the tab by itself (`in-tab.ts`). Never draw a popup into the page by hand.
- The story "Popups / In tabs" shows it.

Not solved: while a popup is open in the tab that is shown, a screen reader does not see the menu and the strip of tabs. The keys for the next and the previous tab work.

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
| Page instead of a screen, or of a record | `not-built`, `screen-missing`, `screen-forbidden`, `record-missing`, `record-forbidden`, `read-failed`, `screen-crashed`; without the frame `page-crashed`, `page-missing` |
| Status and trace id of a refusal | `status-code`, `trace-id` |
| Message that our own code failed in an event | `unexpected-error` |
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
2. The form of `{tab}` is `MDM_CMP_PTN_5` and `MDM_CMP_PTN_new` ([ADR 0013](decisions/0013-addresses.md)). The address shows the url of the program instead ([ADR 0032](decisions/0032-the-url-of-a-program.md)).
3. Both sides have texts of errors: a refusal shows the backend's `message`, and the frontend has its own for what never
   reached the backend, such as no answer.
