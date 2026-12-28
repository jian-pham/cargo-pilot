# Menu, programs and who sees them: design

- **Status:** Approved (2026-12-24). Built, except what "As built" names. The section "Bodies" was written after
  the approval and settles only how the calls look. The names by language ([ADR 0028](decisions/0028-names-by-language.md)) and "As
  built in the frontend" came later at the owner's request; the owner approved them on 2026-12-24.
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

## Added programs

Asked for and approved by the owner on 2026-12-24. The rules are in [Adding a program](../01-business/menu-and-programs.md#adding-a-program).

```mermaid
flowchart LR
    code["Product<br/>platform.program, by migration"] --> base["Product with added programs"]
    added["Added programs and buttons<br/>catalog.program with own"] --> base --> std["Standard: menu_setting of the catalog"] --> company["Tenant: menu_setting of the company"]
    added --> rights["Rights of the roles<br/>platform.role_permission holds the codes"]
```

- They stand in `program` and `program_control` of the catalog, marked `own`, and always `sold`. Packages and starting roles therefore treat them like
  the others. No row about them is written into the database of a company, except the code of a button that a role was given.
- `CatalogCopy` puts them into the menu of the product before the standard is applied. `platform` hears of them through `StandardMenu`: the tree, and
  `added`, the programs with their buttons. `Controls` in `platform` joins those with `program_control`; screens of roles, the context and the rights of a request read only that.
- **No foreign key from `role_permission` to `program_control` any more**, because the button may be known to the catalog only. Two checks take its place: the service
  accepts only codes that `Controls` has, and a stored code that `Controls` does not have is no right. A code left behind goes when its role is saved. The key also
  changed a renamed code; a migration that renames one now does it in both tables. The same key of `starting_role_control` is gone too.
- **A release takes over by itself.** Its migration inserts the program and its buttons as always. A trigger on `catalog.program` finds an added one with that code, turns its row into
  the one of the release and drops the added buttons. The row keeps its id, so packages keep the program, and roles keep the codes that the release brings
  again. A trigger on `program_control` does the same for a button that an added program of another code had; there the starting roles lose it.
- The comparison at the start is between what releases brought only.
- A reserved code (a row in `platform.program` without a permission) is not in the catalog's table, so it can be added. `GET /api/system/programs` takes these
  from the standard menu in memory and marks them `reserved`; packages and starting roles read the table and never see one. Until the database of a company was opened
  since the start, the menu is not known and only the catalog's own rows come. The menu then has it at the end of its
  group with the name that was typed, hidden. What the standard menu had set for that code before is removed.
  One that is set up in its own row (AC-38) keeps all of that instead: its place, its names in other languages and what the standard menu had set. Only a name that is typed replaces that of the menu.
- **Entering a button cannot hand out a right of the product.** Refused are the codes in `program_control` and every code in the access rules of the running version. All
  buttons of one program share the part before the colon and one is `read`, so `user:something` is refused too: its `read` would be that of the users. The package
  is checked for an added right as for any other.
- The rights of a request cost one more query only while there are added buttons.
- Which page a code opens is no part of this: see [Which page a program opens](frontend.md#which-page-a-program-opens).

## Tables

| Table | Columns, besides those of `BaseEntity` | In |
| --- | --- | --- |
| `menu_setting` | `kind` (`AREA`, `GROUP`, `PROGRAM`), `code`, `parent_code`, `name`, `names`, `icon`, `sort_order`, `hidden`. `kind` and `code` unique. An own area or group is a row whose code the product does not have | `catalog` and `platform`, the same shape |
| `program` | Add `active` | `catalog` |
| `program`, `program_control` | For an added program: `own` and `sort_order` of `program`. Proposed | `catalog` |
| `starting_role_control` | `role_code`, `program_code`, `control_code`. Unique together | `catalog` |

`platform` reads the first and second through the `api` of `catalog`, in the same call that gives the package. A program that is off is
one more reason to refuse in that same check, not a second one.

The catalog then also knows the buttons of each program. The application compares its list with that of `platform` when it starts, and does
not start when they differ.

## Calls

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET, PUT | `/api/system/programs`, `/api/system/programs/{code}` | System token | Main name, on or off, code of an added one, how many packages have it |
| POST, DELETE | `/api/system/programs`, `/api/system/programs/{code}` | System token | Add a program; delete an added one |
| GET | `/api/system/menu` | System token | The standard tree, hidden entries too |
| POST | `/api/system/menu/changes`, `/api/system/programs/changes` | System token | Save the whole table, or nothing ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)) |
| PUT, DELETE | `/api/system/menu/{kind}/{code}` | System token | Set one entry; remove the setting |
| GET, PUT | `/api/system/starting-roles/{code}/controls` | System token | The table of one starting role |
| GET | `/api/menu` | `menu:read` | The tenant's tree with, for each entry, what is its own |
| POST | `/api/menu/changes` | `menu:write` | Save the whole table, or nothing |
| PUT, DELETE | `/api/menu/{kind}/{code}` | `menu:write` | Set one entry; back to standard |
| DELETE | `/api/menu` | `menu:write` | The whole menu back to standard |
| GET, PUT | `/api/roles/{id}/controls` | `role:read`, `role:write` | Already in [roles and controls](roles-and-controls.md) |

Refusals: 409 `menuNotEmpty`, `menuNeeded` for rule 8, `staleVersion`; 403
`programOff`. For added programs also 409 `conflict`, `programOfProduct`, `programInPackage`.

## Bodies

One entry of a menu, for both administrators. The answer to `GET` is all of them, in the order of the menu, hidden ones too.

| Field of `MenuEntry` | Is |
| --- | --- |
| `kind`, `code` | `AREA` `ADM`, `GROUP` `ADM_ORG`, `PROGRAM` `ADM_ORG_ROL`. The code of a group has its area in front, because a group's own code is unique in its area only ([ADR 0025](decisions/0025-screen-codes.md)). It stays when the group moves |
| `parentCode` | The area of a group, the group of a program, null for an area |
| `name`, `names`, `icon`, `sortOrder`, `hidden` | As they count now, all layers applied. `name` is the main one, `names` those by language, `{"vi": "Đối tác"}`. `icon` is null where none was chosen |
| `own` | Made by this administrator. Only such an entry can be deleted |
| `changed` | Names of the fields in which this layer differs from the one before, such as `["name"]`. The standard never names `hidden` of a program: nothing before it says whether one is shown, so "back to standard" keeps that |
| `fixed` | Cannot be hidden (rule 8) |
| `version` | Of the setting in this layer, null while there is none |

- `PUT` takes `version` and those of `{parentCode, name, names, icon, sortOrder, hidden}` that were changed. One that is absent stays as this
  layer has it, so that a value nobody touched goes on following the standard. Null means the same as absent. One equal to the layer before removes the own value, and a
  row without any goes. `names` are sent whole; a language that is left out follows the layer before again, and one that is not supported is refused, or kept if it is stored ([ADR 0029](decisions/0029-languages-by-configuration.md)). The answer is the entry. A code nobody has makes an own area or group: it
  starts with `S_` in the standard and with `X_` in a tenant.
- `DELETE` answers 204. For an own entry it deletes it, or refuses with `menuNotEmpty`; for any other it goes back to the layer before.
- `icon` is a name such as `ship`. The frontend has the list; one it does not know is a folder for an area, and no icon for the others. `none` takes the icon of a group or program away. The backend checks only the form.

| Call | Body or answer |
| --- | --- |
| `GET /api/system/programs` | For each program `code`, `alias`, `name` (the main one), `active`, `fixed`, `packages` (how many have it), `own`, `reserved`, `sold`, `controls` `[{code, name, names}]`, `version`. A `reserved` one has `active`, `own` and `sold` false, `packages` 0, no `controls`, and `version` null. PUT and DELETE answer 404 for it |
| `PUT /api/system/programs/{code}` | `version` and those of `{newCode, name, active, url}` that were changed. A `fixed` one cannot be turned off: 409 `menuNeeded`. `newCode` renames an added one, and becomes the `alias` of any other. An empty `url` takes it away |
| `POST /api/system/programs` | `{code, name, url, controls}`, the last two may be absent. `controls` are `{code, name, names}`. 201 with the program as in `GET`, where `own` is true for an added one |
| `PUT /api/system/programs/{code}` | Also `controls` for an added one: all of them, in their order. Absent: they stay. For one of the product 409 `programOfProduct` as soon as they are sent |
| `POST /api/system/programs/changes` | `added` `[{code, name, url, controls}]`, `changed` and `deleted`. Of several in one group, the last of `added` stands first, because the table has the newest first |
| `DELETE /api/system/programs/{code}` | 204, also when the standard menu had changed it. 409 `programOfProduct` for one that a release brought, 409 `programInPackage` while a package has it |
| `GET /api/system/starting-roles` | `[{code, name}]` without `ADMIN`, which always has everything |
| `GET`, `PUT /api/system/starting-roles/{code}/controls` | `{role: {code, name}, controls, version}` with `controls` as in `RoleControls`; takes `{controls, version}` |
| `GET /api/programs` | `menu:read`. What the tenant bought: `[{code, name, area, group, controls}]` as in `GET /api/context` |
| `GET /api/context` | Each program also has `hidden`, true when it, its group or its area is hidden: its address still opens (AC-3). It, its `area` and its `group` also have `icon` |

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

- Entries are added and changed in the cells of the table, which is saved as a whole ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)), with the editors of gridnova: name, other names, the group and the icon. "Detail"
  opens it in the side panel, only to read: `menu?open=PROGRAM.MDM_CMP_PTN`, with the kind in front because an area and a group could share a code. A program does so too:
  `programs?open=MDM_CMP_PTN`. The levels above an entry that a link asks for are opened.
- The group of a program is chosen in a tree of areas, in the cell, which the owner asked for on 2026-12-24. For a group the same editor shows the areas only.
- No list and no panel shows a number for the order: the tree is enough. The owner removed it on 2026-12-24. The order is changed in the menu only.
- **Programs are a tree too**, area, group, program, for both administrators (`program-tree.ts`, and `TreeName` and `useLevels`, which the menu uses as well). An area or group is only a heading there, and one
  without programs is left out. A search opens the levels that lead to a match.
- Shown or hidden is a switch in the row, saved with the table. Dragging a row, "Move up" and "Move down"
  save the `sortOrder` at once, and rest while something waits. They write it between the new neighbours; only when no number is
  left there are the others of that level numbered anew (`src/common/menu/tree.ts`).
- A new area or group is an empty row at its place in the tree (`new-entry.ts`). It is there only in the browser until it is saved. Several can wait. `tableChanges` gives
  each its number then, and one that was moved to another level stands last there.
- A changed or new row stays in sight in its place when its level is closed, or a search or a role leaves it out (`useTreeRows.ts`).
- Rows cannot be dragged while a search or a role leaves some out: nobody could see where one lands.
- A column with what was added or changed here exists only in a build for developers, `NEXT_PUBLIC_TRIAL=on`.
- Other names are written one language at a time: a select of the language and the name beside it, in one cell (`namesEditor.ts`), as the owner decided on 2026-12-24. The languages come from
  the backend (`useLanguages`, [ADR 0029](decisions/0029-languages-by-configuration.md)).
- **Programs** shows every code of the product; one that is only reserved is grey, turned off and says "No page yet". Its cells are edited like any other; `POST /programs/changes` with `version` null then adds it (AC-38). "New" puts an empty line right below the
  chosen one (`blankProgram` and `withNew` in `new-program.ts`), with the code and name of a chosen reserved program, or the beginning of a code in the chosen area or group. Without a chosen
  line it is the last one. Saved, the program stands in the group that its code names, and the table scrolls to it. Name, page, and on or off are cells of the table
  for both, and code and buttons for an added one. Save asks once when it turns programs off. "Delete" stands above the list and works only for an added one.
- The rights grid has a row for each area and group with a box, half ticked while only some below it are. A click on a half ticked one ticks everything. It does the same
  as a click on each box below it: `read` comes along, and the backend refuses to save a right that the user may not give. The grid has no search and folds nothing, so
  everything that a box stands for is a row of the grid.
- Where a screen stands comes from `GET /api/system/menu` for the starting roles, and from `GET /api/context` for a company, because whoever changes roles may not have
  `menu:read`. The context has only the screens that this user can open. The others stand last, below no area or group, and are ticked one by one.
- `ADM_MNU_ROL` shows the list of roles without the button to add one: its buttons belong to `ADM_ORG_ROL`.
- The preview offers the roles of the first page of the list of roles.

The editor is `src/common/menu`, the grid of rights `src/common/rights`. `app-testing/mock/system.mjs`
answers the calls of the system administrator too.

## What a program is, and how it is shown

Approved by the owner on 2026-12-26, and built. Business: [the section of the same name](../01-business/menu-and-programs.md#what-a-program-is-and-how-it-is-shown).

| Subject | Design |
| --- | --- |
| Main name | Programs writes `name` of `catalog.program`, no longer `menu_setting`. `CatalogCopy` puts it on the entry of the product before the standard is applied, so the menu follows it |
| Names set until now | Stay in `menu_setting` and count as names of the menu. Programs then shows the main name again for a program that was renamed there |
| Hidden at first | Every program of the product and every added one enters the tree with `hidden` true. A migration of the catalog writes `hidden` false into `menu_setting` for each program that is in the catalog then and has no value of its own there. Those of `NeededPrograms` are never hidden, as today |
| Icon | The check that allows an `icon` for an `AREA` only goes, in `menu_setting` of both databases, and with it the refusal in `MenuLayer`. `GET /api/context` also gives the `icon` of the group and of the program. The panel draws one only where it was chosen |
| Change of a code | The row in `POST /api/system/programs/changes`, and the body of `PUT`, may have `newCode`. One transaction changes `program`, `program_control`, `starting_role_control` and `menu_setting` of the catalog. If the new code is of another group, the program goes to the end of that group, unless the menu had moved it |
| Refusals of it | As for a new code. A company's own setting for the old code stays behind without effect, as for a deleted program |
| Code of the product | `alias` of `catalog.program` ([ADR 0033](decisions/0033-the-page-is-found-by-the-code.md)). See [Code and buttons in the table](#code-and-buttons-in-the-table) |
| Calls | `names` leaves the bodies of `/api/system/programs`. `packages` stays in the answer: the question before turning one off needs it |

| Screen | Changes |
| --- | --- |
| Programs | Columns: name, code, URL, buttons, state. The code is edited in its cell. A new one is typed in a line of the table, and a note says that it must be shown in the menu |
| Standard menu, and the menu of a company | The icon can be chosen in every row. The rest is as built |
| Packages | `RecordPanel` gets the tabs "Details" and "Programs". The second is the tree of `program-tree.ts`, only to read. Which programs a package has is still changed in the cell of the list |

**Rejected alternatives**

- **Names by language in both screens**, as the legacy system has them. There they are names of different things: its menus hold no programs. Here one tree holds all three levels.
- **Really renaming programs of the product.** Codes stand in the databases of companies, in bookmarks and in the source.

### Code and buttons in the table

Asked for by the owner on 2026-12-27, and built. This text was written with it and is not reviewed yet.

| Subject | Design |
| --- | --- |
| Code | A cell for every program. An added one is renamed. One whose code the product knows gets an `alias`, also a `reserved` one, so that no second line appears for it; so does an added one that takes a code which another program still has inside. Typing the own code again takes the alias away |
| To the user | `CatalogCopy` puts the `alias` on the entry of the menu, so both menus, `GET /api/programs` and `GET /api/context` have it. The frontend shows it, searches by it and finds the page by it |
| Buttons | The cell only shows their names. A double click or Enter opens the side panel at "Buttons", where they are set and saved ([design](buttons.md)). `edit.open` of a column does this for any value that is more than a cell can hold |
| URL | A cell with a link to the page on the tenants' site, in a new tab; without a URL it shows the code. Marked when this version has no page for the code (`page-ids.json`). Not a link before the row is saved. `urls()` of `StandardMenu` and `GET /api/context` carry it. The unique keys of URL and `alias` are checked at the end of the transaction, so two programs can change places in one save ([ADR 0032](decisions/0032-the-url-of-a-program.md)) |
| Areas and groups | Only headings here. The menu of a right click leads to the standard menu, where their name, icon and place are changed |
| Side panel | "Details" is only read: the table has everything of it that can be changed. "Buttons" is a form |
| Rights of the product | Locked. Its source asks for their codes, and the application does not start when they differ from those in the database of a company |

**Tasks**

- [x] 6. Names and hidden at first: the two sources, the migration, the merge (AC-27, AC-28, AC-29)
- [x] 7. Icons on every level, both sites (AC-30)
- [x] 8. Change of a code (AC-31)
- [x] 9. The columns of Programs, and the mark of a code without a page (AC-32, AC-36)
- [x] 10. The tab of a package (AC-33)

## Rejected alternatives

- **One menu in the catalog, copied to each tenant.** A change must reach many databases and can fail halfway.
- **Editing the product's tables.** The next migration that adds a program would meet names it does not expect, and "back to
  standard" would have nothing to go back to.
- **A right for each menu entry, beside that of the program.** Two lists of rights drift apart. The menu follows the role.
- **An address of another site as the page.** It would lead users away.
- **A table of their own for added programs and buttons.** Packages and starting roles would each need a second list of what they hold.
- **Copying added programs into the database of each company**, to keep the foreign key. Many databases, and one that is not reachable stays behind.
- **A rule that each migration must write `ON CONFLICT`** instead of the triggers. Whoever forgets it learns that in production, when the release does not start.

## Risks

- A code of a button that was removed, and is later used again with another meaning, still counts in the roles of companies that were not saved since. A release that
  brings a new button can delete the code from `role_permission` first.
- A tenant that renamed a program does not recognise the name in our help or in a message from us. The code is shown beside it.
- Names in the menu come from three layers. The merge lives in one class with unit tests of its own.

## Tasks

- [x] 1. The merge of the layers, and `menu_setting` in both databases (AC-1, AC-2)
- [x] 2. Programs on and off (AC-4)
- [x] 3. Calls and screens of the system administrator (AC-5, AC-8)
- [x] 4. The program `ADM_MNU_MST` (AC-3, AC-6, AC-7)
- [x] 5. The rights grid, used by `ADM_MNU_ROL` and the starting roles

Task 5 for the roles of a tenant belongs to roles and controls, which is approved, and does not wait for this file.
