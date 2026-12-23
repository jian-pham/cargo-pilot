# Menu: design

- **Status:** Draft, waiting for the owner. **Built**, because the owner asked for it on 2026-12-23: a tree of three levels, a
  search, always small with icons only, and small again once a screen is chosen. The rest of this file is how that was done.
- **Module:** `platform` in the backend, `src/shell` in the frontend

## The three levels

| Level | Is | Table | Today |
| --- | --- | --- | --- |
| 1. Area | An icon in the strip | `platform.menu_area` | Master data |
| 2. Group | A heading that folds | `platform.menu_group`, `menu_area_id` | Companies |
| 3. Screen | What opens a tab | `platform.program`, `menu_group_id` | Trade partners |

- Every screen is at level 3. Two tables instead of one that points to itself: the keys alone then refuse a fourth level, a
  screen without a group and a circle.
- The backend owns the names of all levels, in English and Vietnamese, and their order.
- The icon belongs to the frontend, by the code of the area, in `ICONS` of `SideMenu.tsx`. An area without one gets a folder.
- A user sees a screen when the role holds its permission. An area or group without any such screen is not shown.

## The call

`GET /api/context` lists the screens in the order of the menu. Each names the levels above it, and the frontend makes the tree.

```json
{ "code": "PARTNER", "name": "Trade partners", "area": { "code": "MASTER", "name": "Master data" }, "group": { "code": "COMPANIES", "name": "Companies" } }
```

One flat list, because the tabs need it too and an empty branch cannot occur.

## On the screen

```text
+----+-----------------------+
| Q  | [ Search the menu   ] |
| ^  | v Master data         |
| #  |   v Companies         |
|    |       Trade partners  |
+----+-----------------------+
 strip  tree, over the screen
```

| The user | What happens |
| --- | --- |
| Looks at the strip | 48 px wide, always: search, home, then one icon for each area. The name shows when the mouse rests on it. The area of the open screen is marked |
| Clicks an area | The tree opens over the screen, which does not move. That area is unfolded, the others are folded |
| Clicks the search icon | The same tree with everything unfolded |
| Types | The cursor is already in the search. Accents and capitals may be left out, each word must occur, and the name of an area or group finds all its screens. What is found is unfolded |
| Presses Enter in the search | The first screen found opens |
| Presses arrow up or down | Moves through the search, headings and screens |
| Chooses a screen | Its tab opens, or the open one is shown as it was left. **The tree closes** |
| Presses Escape or clicks elsewhere | The tree closes, nothing opens |

A record belongs to its list, so the list stays marked while a record is open. Nothing about the menu is remembered.

## Rejected alternatives

- **A menu that widens and pushes the screen aside.** Tables and the grid would be laid out again at each opening.
- **Opening when the mouse passes.** It opens by accident on the way to the tabs, and does not exist on a touch screen.
- **The icon's name in the database.** The frontend would have to ship every icon, or fail on a name it does not know.

## Risks

- An icon alone says little to a new user. The name on hover helps with a mouse, not on a touch screen.
- With one real screen today, the tree is mostly headings. Several branches exist only in a build with the trial pages.

## Adding to it

A new screen names its group in the migration that adds the program, and its code is `{area}_{group}_{screen}`, such as
`acc_opr_inv` ([ADR 0025](decisions/0025-screen-codes.md)). A new area or group is a row in its table, and a new area
also gets an icon in `ICONS`.
