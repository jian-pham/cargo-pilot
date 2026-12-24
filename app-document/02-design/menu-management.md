# Menu, programs and who sees them: design

- **Status:** Approved (2026-12-24). Built, except what "As built" names. The section "Bodies" was written after
  the approval and settles only how the calls look. The names by language ([ADR 0028](decisions/0028-names-by-language.md)) and "As
  built in the frontend" came later at the owner's request, and wait for approval.
- **Business:** [Menu, programs and who sees them](../01-business/menu-and-programs.md)
- **Builds on:** [Menu](menu.md), [roles and controls](roles-and-controls.md), [three levels](three-levels.md)
- **Module:** `catalog` for the standard, `platform` for the tenant

## Three layers, the last one wins

```mermaid
flowchart LR
    code["Product: areas, groups, programs, buttons<br/>by migration, in each tenant's database"] --> std["Standard: changes by the<br/>system administrator, in the catalog"]
    std --> own["Tenant: changes by its<br/>administrator, in its database"] --> menu[Menu of a user]
    rights["Program is on, package, role"] --> menu
```

A layer holds only differences. An area or group of a tenant's own has a code that starts with `X_`, so that a later one of the product
never takes its place. A screen keeps its code wherever it is moved ([ADR 0025](decisions/0025-screen-codes.md)).
 A null means "as the layer before". So the tables of [Menu](menu.md) and the keys of the approved
roles design stay as they are, and nothing is copied from one database to another.

## Tables

| Table | Columns, besides those of `BaseEntity` | In |
| --- | --- | --- |
| `menu_setting` | `kind` (`AREA`, `GROUP`, `PROGRAM`), `code`, `parent_code`, `name`, `names`, `icon`, `sort_order`, `hidden`. `kind` and `code` unique. An own area or group is a row whose code the product does not have | `catalog` and `platform`, the same shape |
| `program` | Add `active` | `catalog` |
| `starting_role_control` | `role_code`, `program_code`, `control_code`. Unique together | `catalog` |

`platform` reads the first and second through the `api` of `catalog`, in the same call that gives the package. A program that is off is
one more reason to refuse in that same check, not a second one.

The catalog then also knows the buttons of each program. The application compares its list with that of `platform` when it starts, and does
not start when they differ.

## Calls

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET, PUT | `/api/system/programs`, `/api/system/programs/{code}` | System token | Names, on or off, how many packages have it |
| GET | `/api/system/menu` | System token | The standard tree, hidden entries too |
| PUT, DELETE | `/api/system/menu/{kind}/{code}` | System token | Set one entry; remove the setting |
| GET, PUT | `/api/system/starting-roles/{code}/controls` | System token | The table of one starting role |
| GET | `/api/menu` | `menu:read` | The tenant's tree with, for each entry, what is its own |
| PUT, DELETE | `/api/menu/{kind}/{code}` | `menu:write` | Set one entry; back to standard |
| DELETE | `/api/menu` | `menu:write` | The whole menu back to standard |
| GET, PUT | `/api/roles/{id}/controls` | `role:read`, `role:write` | Already in [roles and controls](roles-and-controls.md) |

Refusals: 409 `menuNotEmpty`, `menuNeeded` for rule 8, `staleVersion`; 403
`programOff`.

## Bodies

One entry of a menu, for both administrators. The answer to `GET` is all of them, in the order of the menu, hidden ones too.

| Field of `MenuEntry` | Is |
| --- | --- |
| `kind`, `code` | `AREA` `ADM`, `GROUP` `ADM_ORG`, `PROGRAM` `ADM_ORG_ROL`. The code of a group has its area in front, because a group's own code is unique in its area only ([ADR 0025](decisions/0025-screen-codes.md)). It stays when the group moves |
| `parentCode` | The area of a group, the group of a program, null for an area |
| `name`, `names`, `icon`, `sortOrder`, `hidden` | As they count now, all layers applied. `name` is the main one, `names` those by language, `{"vi": "Đối tác"}`. `icon` only for an area |
| `own` | Made by this administrator. Only such an entry can be deleted |
| `changed` | Names of the fields in which this layer differs from the one before, such as `["name"]` |
| `fixed` | Cannot be hidden (rule 8) |
| `version` | Of the setting in this layer, null while there is none |

- `PUT` takes `version` and those of `{parentCode, name, names, icon, sortOrder, hidden}` that were changed. One that is absent stays as this
  layer has it, so that a value nobody touched goes on following the standard. Null means the same as absent. One equal to the layer before removes the own value, and a
  row without any goes. `names` are sent whole; a language that is left out follows the layer before again. The answer is the entry. A code nobody has makes an own area or group: it
  starts with `S_` in the standard and with `X_` in a tenant.
- `DELETE` answers 204. For an own entry it deletes it, or refuses with `menuNotEmpty`; for any other it goes back to the layer before.
- `icon` is a name such as `ship`. The frontend has the list; one it does not know is a folder. The backend checks only the form.

| Call | Body or answer |
| --- | --- |
| `GET /api/system/programs` | As today, and for each `name`, `names`, `active`, `fixed`, `packages` (how many have it), `controls` `[{code, name}]`, `version` |
| `PUT /api/system/programs/{code}` | `version` and those of `{name, names, active}` that were changed. A `fixed` one cannot be turned off: 409 `menuNeeded` |
| `GET /api/system/starting-roles` | `[{code, name}]` without `ADMIN`, which always has everything |
| `GET`, `PUT /api/system/starting-roles/{code}/controls` | `{role: {code, name}, controls, version}` with `controls` as in `RoleControls`; takes `{controls, version}` |
| `GET /api/programs` | `menu:read`. What the tenant bought: `[{code, name, area, group, controls}]` as in `GET /api/context` |
| `GET /api/context` | Each program also has `hidden`, true when it, its group or its area is hidden: its address still opens (AC-3). Each `area` also has `icon` |

## Screens

| Screen | System administrator | Tenant administrator |
| --- | --- | --- |
| Program Management | `/system/{lang}/programs` | `ADM_MNU_PGM`, only to read |
| Master Menu | `/system/{lang}/menu` | `ADM_MNU_MST` |
| Menu Role Management | `/system/{lang}/starting-roles` | `ADM_MNU_ROL`, which shows the list of `ADM_ORG_ROL` |

The codes follow [ADR 0025](decisions/0025-screen-codes.md).

- **Menu**: one grid as a tree of three levels. Order, names and hidden are edited in the cells; a menu on the row moves it to another
  group. An own value is marked, with "back to standard" beside it. A preview shows the menu as a chosen role sees it.
- **Rights of a role**: one grid, a row for each program under its area and group, a box to tick for each button. Ticking an area
  or group ticks what is below. Ticking any button also ticks `read`.
- Both use the same component for the two administrators, in `src/common`; only the calls differ.
- Every table is gridnova ([ADR 0012](decisions/0012-gridnova-data-grid.md)).

**As built in the frontend**, which differs from the above:

- An entry is added and changed in its row ([ADR 0026](decisions/0026-where-a-record-opens.md)), with the editors of gridnova: name, other names, the group, and the icon of an area. "View"
  opens it in the side panel, only to read: `menu?open=PROGRAM.MDM_CMP_PTN`, with the kind in front because an area and a group could share a code. A program does so too:
  `programs?open=MDM_CMP_PTN`. The levels above an entry that a link asks for are opened.
- The group of a program is chosen in a tree of areas, in the cell, which the owner asked for on 2026-12-24. For a group the same editor shows the areas only.
- The menu has no column with an index: the tree shows the order. The owner removed it on 2026-12-24. The list of programs keeps it, and there the index is typed in the row.
- **Programs are a tree too**, area, group, program, for both administrators (`program-tree.ts`, and `TreeName` and `useLevels`, which the menu uses as well). An area or group is only a heading there, and one
  without programs is left out. A search opens the levels that lead to a match.
- Shown or hidden is a switch in the row. The index is counted from `sortOrder`, so no two are the same and nothing is stored for it; `numberOf` puts those of the levels above before it. Dragging a row,
  "Move up", "Move down" and the index in the list of programs all save the `sortOrder` between the new neighbours; only when no number is
  left there are the others of that level numbered anew (`src/common/menu/tree.ts`).
- A new area or group is an empty row at its place in the tree (`new-entry.ts`). It is there only in the browser until it is saved.
- Rows cannot be dragged while a search or a role leaves some out: nobody could see where one lands.
- A column with what was added or changed here exists only in a build for developers, `NEXT_PUBLIC_TRIAL=on`.
- Other names are written as JSON in one field, `{"vi": "Đối tác"}`, at the owner's request.
- Ticking a whole area or group in the rights grid is not built. The grid has a row for each screen.
- `ADM_MNU_ROL` shows the list of roles without the button to add one: its buttons belong to `ADM_ORG_ROL`.
- The preview offers the roles of the first page of the list of roles.

The editor is `src/common/menu`, the grid of rights `src/common/rights`. `app-testing/mock/system.mjs`
answers the calls of the system administrator too.

## Rejected alternatives

- **One menu in the catalog, copied to each tenant.** A change must reach many databases and can fail halfway.
- **Editing the product's tables.** The next migration that adds a program would meet names it does not expect, and "back to
  standard" would have nothing to go back to.
- **A right for each menu entry, beside that of the program.** Two lists of rights drift apart. The menu follows the role.

## Risks

- A tenant that renamed a program does not recognise the name in our help or in a message from us. The code is shown beside it.
- Names in the menu come from three layers. The merge lives in one class with unit tests of its own.

## Tasks

- [x] 1. The merge of the layers, and `menu_setting` in both databases (AC-1, AC-2)
- [x] 2. Programs on and off (AC-4)
- [x] 3. Calls and screens of the system administrator (AC-5, AC-8)
- [x] 4. The program `ADM_MNU_MST` (AC-3, AC-6, AC-7)
- [x] 5. The rights grid, used by `ADM_MNU_ROL` and the starting roles

Task 5 for the roles of a tenant belongs to roles and controls, which is approved, and does not wait for this file.
