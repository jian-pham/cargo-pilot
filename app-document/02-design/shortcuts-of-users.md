# Shortcuts of a user: design

- **Status:** Draft (2026-12-24). The owner asked that users set their own shortcuts, as in VS Code. Nothing of it is built.
- **Builds on:** [Keyboard shortcuts](shortcuts.md) for the layers, [Settings](settings.md) for storing
- **Module:** `src/common/shortcuts` for both sites; `platform` stores for tenants, `catalog` for system administrators

## What a user sees

"Keyboard shortcuts" in the menu of the account, and `Ctrl+/`, open the list. It gets a second view, **All shortcuts**, where they are changed:

```text
+-----------------------------------------------------------------+
| Keyboard shortcuts                       [Here now] [All]     x |
| [ Search by name...            ] [Search by keys]  [Reset all]  |
| Does                  | Where       | Keys          |           |
| Search the menu       | Everywhere  | Ctrl + K      |           |
| New record            | Lists       | Alt + A       | Mine  [<] |
| Save                  | Forms       | Ctrl + S      |           |
| Close the tab         | Everywhere  | -             | Mine  [<] |
+-----------------------------------------------------------------+
```

- A click on a row asks for the new keys: "Press the keys, Escape to cancel, Delete for none".
- **A key in use is named before it is taken:** "Alt+N is New record. Use it here instead?" The other one is then without a key.
- The arrow gives back our key, "Reset all" every one of them. It works at once, without a reload.
- "Search by keys" answers "what does Alt+R do?".

## Rules

1. **An action has a fixed name**, such as `form.save`, `list.new`, `tab.close`. What is stored and what the code binds is that name, never the
   keys. All actions stand in one file with their default keys, so the list can show those of screens that are not open.
2. **Only differences are stored**: `{"list.new": "alt+a", "tab.close": null}`. A default that we change later reaches everybody who did not
   touch it.
3. **Two actions collide only when both can work at once**: in the same layer, or one of them everywhere. Popups and screens may share a key,
   because the popup wins, as today.
4. **Refused keys:** one letter or digit alone, Enter, Escape, Tab, the arrows, and what the browser keeps (`Ctrl+N`, `Ctrl+T`, `Ctrl+W`,
   `Ctrl+Tab`). `F1` to `F12` are allowed, except `F5`, `F11` and `F12`.
5. A stored name that no longer exists, or keys that are now refused, are ignored, never an error.
6. The keys within a cell of the grid stay as they are. They belong to the grid.
7. `Ctrl+/` can be changed too. The menu of the account always leads to the list, so nobody is locked out.

## Storing

| Site | Where | Read |
| --- | --- | --- |
| Tenants | A value of the user in `platform.setting_value`: place `GENERAL`, name `shortcuts` | With `GET /api/context`, so the first key already works |
| `/system` | A column `shortcuts` of type `jsonb` on the account, in the catalog | With `GET /api/system/context` |

The backend checks the form and the size, not whether an action exists: only the frontend knows the actions. One call at each site saves
the whole map: `PUT /api/settings/shortcuts` and `PUT /api/system/shortcuts`.

## Rejected alternatives

- **In the browser only** (localStorage). Simple, but gone on another computer, and two people at one computer would share them.
- **Two keys after each other**, as `Ctrl+K Ctrl+S` in VS Code. We have about ten actions; one key each is enough.
- **A file to edit**, as VS Code also has. Nobody in an office wants it.
- **Keys set by the tenant for all its users.** Nobody has asked, and `setting_value` allows it later without a change.

## Tasks

1. Names for the actions in one file; `useShortcuts` takes a name instead of keys. Nothing changes for the user.
2. Storing and reading at both sites, with tests that one user's keys do not reach another.
3. The view "All": change, conflict, reset, search. Tests at both sites.

## Questions

| | Question | Proposal |
| --- | --- | --- |
| 1 | Are the keys kept with the account, or in the browser? | With the account |
| 2 | May a company set keys for all its users? | Not now |
| 3 | Do system administrators at `/system` get it too? | Yes, in the same task |
