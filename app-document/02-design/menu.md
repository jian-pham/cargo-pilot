# Menu: design

- **Status:** Approved by the owner on 2026-12-24. **Built**, because the owner asked for it: on 2026-12-23 three levels and a search, on
  2026-12-24 a side menu with names that can be made small, and a panel with a column for each group. The rest is how that was done.
- **Module:** `platform` in the backend, `src/shell` in the frontend

## The three levels

| Level | Is | Table | Example |
| --- | --- | --- | --- |
| 1. Area | A row of the side menu | `platform.menu_area` | Master data |
| 2. Group | A column of the panel | `platform.menu_group`, `menu_area_id` | Companies |
| 3. Screen | What opens a tab | `platform.program`, `menu_group_id` | Trade partners |

- Every screen is at level 3. Two tables instead of one that points to itself: the keys alone then refuse a fourth level, a
  screen without a group and a circle.
- The backend owns the names of all levels, a main one and others by language ([ADR 0028](decisions/0028-names-by-language.md)), and their order. The tables are the product; the system
  administrator and then the company change it on top ([Menu and programs](menu-management.md)).
- The backend may name an icon for an area, a group or a screen, which an administrator chose. The pictures belong to the frontend, in `src/common/menu/icons.ts`,
  which also has one for each area of the product. An area without either gets a folder, a group or a screen without one gets none.
- A user sees a screen when the role holds its permission. One that is not built has none: only a role of the system has it
  ([ADR 0025](decisions/0025-screen-codes.md)), and it is hidden, by the owner's wish of 2026-12-24. An administrator can show it in Master menu, in grey. Once
  it is built, the standard menu still has to show it, as every screen but those for administration (the owner, 2026-12-26). An area or group without any such screen is not shown.

## The call

`GET /api/context` lists the screens in the order of the menu. Each names the levels above it, and the frontend makes the tree.

```json
{ "code": "MDM_CMP_PTN", "name": "Trade partners", "icon": null, "area": { "code": "MDM", "name": "Master data", "icon": null }, "group": { "code": "MDM_CMP", "name": "Companies", "icon": null }, "hidden": false }
```

The code of a group has its area in front: a group can move to another area, where its own code may be taken. A `hidden` screen is
in the list and not in the menu, because its address still opens.

One flat list, because the tabs need it too and an empty branch cannot occur.

## On the screen

```text
+------------------+---------------------------------+
| Q  Search        | [ Search the menu             ] |
| ^  Home          | Companies      | Places         |
| #  Master data > |   Trade ...    |   Ports        |
|                  |   ...          |   ...          |
| <  Collapse menu |                |                |
+------------------+---------------------------------+
 side menu          panel, over the screen
```

| The user | What happens |
| --- | --- |
| Looks at the side menu | 240 px wide: search, home, then icon and name of each area. The area of the open screen is marked |
| Presses the button at the bottom | It shrinks to 48 px with icons only, and the name shows when the mouse rests on one; or it widens again. The choice is kept in the cookie `menu`, so the server draws the right width at once |
| Has a window below 1024 px, such as half of a screen | Always 48 px, without that button. The name shows when the mouse rests on an icon |
| Clicks an area | The panel opens over the screen, which does not move. It shows that area only, each group as a column |
| Clicks the search icon | The same panel with every area under its own heading |
| Types | The cursor is already in the search. Accents and capitals may be left out, each word must occur, and the name of an area or group finds all its screens. It looks in all areas |
| Presses Enter in the search | The first screen found opens |
| Presses arrow up or down | Moves through the search and the screens |
| Chooses a screen | Its tab opens, or the open one is shown as it was left. **The panel closes** |
| Presses Escape or clicks elsewhere | The panel closes, nothing opens |

A record belongs to its list, so the list stays marked while a record is open. Only the width of the side menu is remembered.

## Rejected alternatives

- **A panel that pushes the screen aside.** Tables and the grid would be laid out again at each opening. Only the button at the
  bottom does that, and it is pressed rarely.
- **Always 48 px, icons only.** Built first. An icon alone says little to a new user.
- **A tree that folds.** Built first. Columns show all screens of an area without another click.
- **Opening when the mouse passes.** It opens by accident on the way to the tabs, and does not exist on a touch screen.
- **The icons of the product in the database.** The frontend would have to ship every icon, or fail on a name it does not know. A name
  that an administrator chose is stored, from the few that the screen offers.

## Risks

- When small, the names show with a mouse only, not on a touch screen.
- An administrator who shows a screen that is not built gets an entry that answers 404.

## In system administration

The same strip, `src/common/menu/SideBar.tsx`, stands at the side of `/system`, and the cookie is one for both. Its entries are links, without a
panel and a search: there are eight pages and no areas.

## Adding to it

A new screen names its group in the migration that adds the program, and its code is `{area}_{group}_{screen}`, such as
`ACC_OPR_INV` ([ADR 0025](decisions/0025-screen-codes.md)). One that is built also
gets a row in `program` of the catalog, and one in `menu_setting` there with `hidden` false if companies shall see it at once. A new area or group is a row in its table, and a new area
also gets an icon in `src/common/menu/icons.ts`.
