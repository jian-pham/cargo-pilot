# Shortcuts of a user: design

- **Status:** Approved (2026-12-24) and built at both sites. The owner asked that users set their own shortcuts, as in VS Code.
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
   keys. All actions stand in one file, `actions.ts`, with their default keys, so the list can show those of screens that are not open.
2. **Only differences are stored**: `{"list.new": "alt+a", "tab.close": null}`. A default that we change later reaches everybody who did not
   touch it. When it changes into keys that a user gave to something else, the user's choice wins and ours is without keys.
3. **Two actions collide only when both can work at once**: in the same layer, or one of them everywhere. Popups and screens may share a key,
   because the popup wins, as today. Giving back our key asks too, when something else has it by now.
4. **Refused keys:** any key without Ctrl or Alt, as it writes, deletes or scrolls, except `F1` to `F12` without `F5`, `F11` and `F12`; Enter,
   Escape, Tab and the arrows, also with Ctrl or Alt; what the browser or the system keeps (`Ctrl+N`, `Ctrl+T`, `Ctrl+W`, `Ctrl+Tab`,
   `Ctrl+PageUp`, `Ctrl+PageDown`, `Alt+F4`); and what everybody edits text with (`Ctrl+A`, `C`, `X`, `V`, `Y`, `Z`).
5. A stored name that no longer exists, or keys that are now refused, are ignored, never an error.
6. The keys within a cell of the grid stay as they are. They belong to the grid.
7. `Ctrl+/` can be changed too. The menu of the account always leads to the list, so nobody is locked out.

## Storing

| Site | Where | Read |
| --- | --- | --- |
| Tenants | A value of the user in `platform.setting_value`: place `GENERAL`, name `shortcuts` | With `GET /api/context`, so the first key already works |
| `/system` | A row `shortcuts` of the account in `catalog.system_setting`. Until 2026-12-25 it was a column of the account | With `GET /api/system/context` |

The backend checks the form and the size, not whether an action exists: only the frontend knows the actions. One call at each site saves
the whole map: `PUT /api/settings/shortcuts` and `PUT /api/system/shortcuts`. An empty map leaves nothing stored.

Choosing keys is no new version of a system administrator's account, so nobody who has it open is refused with `staleVersion`. It has no line in
the log of the system either. For tenants it is a change of a `SettingValue` in the history, like the columns.

When saving fails, the user is told and has the keys that are stored.

## Rejected alternatives

- **In the browser only** (localStorage). Simple, but gone on another computer, and two people at one computer would share them.
- **Two keys after each other**, as `Ctrl+K Ctrl+S` in VS Code. We have about ten actions; one key each is enough.
- **A file to edit**, as VS Code also has. Nobody in an office wants it.
- **Keys set by the tenant for all its users.** Nobody has asked, and `setting_value` allows it later without a change.

## Decided

By the owner on 2026-12-24, each as proposed.

| | Question | Answer |
| --- | --- | --- |
| 1 | Are the keys kept with the account, or in the browser? | With the account |
| 2 | May a company set keys for all its users? | Not now |
| 3 | Do system administrators at `/system` get it too? | Yes, in the same task |
