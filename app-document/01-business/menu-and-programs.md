# Menu, programs and who sees them

- **Status:** Approved (2026-12-24). The owner asked on 2026-12-23 for the three screens Master Menu, Program Management and Menu
  Role Management, set by both the system administrator and the tenant administrator, and agreed to the rest. The section
  "Names and arranging" was written afterwards; the owner approved it on 2026-12-24.

## Goal

The menu can be arranged without a developer. The system administrator sets what every tenant starts from; a tenant's administrator
fits it to their own company and decides which role sees what.

## The three screens

| Screen | System administrator, for all tenants | Tenant administrator, for their own tenant |
| --- | --- | --- |
| **Program Management** | The list of all programs with their buttons: the main name, the page, and on or off | Reads the programs the tenant has bought |
| **Master Menu** | The standard menu: areas, groups, the place and order of each program | The same tree, changed for this tenant: name, icon, order, place, hidden |
| **Menu Role Management** | The rights that the starting roles of a *new* tenant get | Which programs and buttons each role has, by the rules in [Roles](roles-and-permissions.md) |

## Not included

A menu for a single user, favourites, and links to other sites. Making the page of a program, and the functions that its buttons call: that is always a
release. Which buttons there are, and which function each calls, is [set on the screen](buttons.md). Which page a program opens is set on the screen. Adding the *program* on a screen was in this list too, until the owner asked for it on 2026-12-24: see
[Adding a program](#adding-a-program).

## Data

| Object | Fields and rules |
| --- | --- |
| Area, group | Code (unique, never changes), names in English and Vietnamese, order, and an icon from a fixed list; an area always has one |
| Program | Code, name, page, buttons, and on or off are set on the screen Programs; those of the product keep their code and buttons. The menu sets how it is shown: [What a program is](#what-a-program-is-and-how-it-is-shown) |
| Change of a tenant | Only what differs from the standard: a name, an icon, an order, a group, hidden |

## States and rules

1. The menu always has three levels: area, group, program.
2. A tenant's own setting wins over the standard. What it did not touch follows the standard, also when that changes later.
3. "Back to standard" removes the tenant's setting of one entry or of the whole menu.
4. Hiding tidies the menu and is **not** a right. Only a role or the package refuses a call.
5. A program that the system administrator turns off is out of every menu, and its calls are refused, until it is on again. Its data
   and the rights of roles stay. The programs for administration cannot be turned off.
6. A program is seen when it is on, shown in the standard menu, in the package, given by a role, and not hidden.
7. An area or group that still holds something cannot be deleted. One of the standard can only be hidden by a tenant.
8. The programs for administration cannot be hidden from a tenant administrator, or nobody could undo it.
9. Changing the starting roles does not touch tenants that already exist: their roles are their own.
10. A change is seen when a user next loads the page. A right works from the next request.
11. Every change is logged: who, when, before and after.

## Permissions

`menu:read` and `menu:write` in the tenant, only for `ADMIN` at first. The system administrator has the standard by being one.

## Acceptance criteria

- **AC-1** Given a renamed group in one tenant, then another tenant still sees the standard name.
- **AC-2** Given a tenant that changed one group, when the standard changes another, then the tenant sees that change.
- **AC-3** Given a hidden program, when a user with the right opens its address, then it opens.
- **AC-4** Given a program that is turned off, then it is in no menu and a direct call is refused, in every tenant.
- **AC-5** Given a group with programs, when somebody deletes it, then it is refused.
- **AC-6** Given a tenant administrator who changed the menu, when they choose "back to standard", then it equals the standard.
- **AC-7** Given a user without `menu:write`, when they call it directly, then it is refused.
- **AC-8** Given changed starting roles, then a new tenant has them and an existing one is unchanged.

## Names and arranging

The owner asked for these points on 2026-12-24, and approved the wording and the criteria on the same day. They are built.

1. **Order.** The menu and the list of programs are both a tree of area, group and program, in the same order. The tree shows it, so no number does.
   It is changed in the menu only (point 5); the programs follow.
2. **Main name and other names.** Every area, group and program has one main name, and may have names in other languages. A user sees
   the name in the language they chose, and the main name when there is none for that language. A new language needs no change of the tables.
   This replaces "names in English and Vietnamese" above.
3. **Programs.** The system administrator turns a program on or off in its row. It is saved with the table, and only turning off asks first (the owner, 2026-12-25). One of administration is locked (rule 5).
4. **Between the lists.** A program leads to its place in the menu, and an entry of the menu leads to its program.
5. **Arranging.** A row is dragged to another place of its level, or into another area or group, and that is saved at once. "Move up" and "Move
   down" do the same without a mouse.
6. **New area or group.** It is typed in a row of the tree. With an area chosen it is a group in it, with a group or program chosen a group
   right below that group, and with nothing chosen an area at the end.
7. **What was changed here** is not shown in a column: it helps only developers. "Back to standard" is offered on exactly those rows.

- **AC-10** Given a program with a name in Vietnamese only, then a reader in Vietnamese sees that name and any other reader the main name.
- **AC-11** Given a program that is moved to the first place of its group, then it is the first there in the menu and in the list of programs.
- **AC-12** Given a program in the list, when the administrator chooses its place in the menu, then the menu opens with it, and the way back leads to
  the program.
- **AC-13** Given a program that is on, when it is turned off in its row and the table is saved, then a question comes first; turning it on asks nothing.
- **AC-14** Given a chosen area, when a new entry is added, then a row to type in appears in that area; with nothing chosen it is a new area at the end.
- **AC-15** Given a program that is dragged into another group, then it stands there after the page is loaded again.
- **AC-16** Given an entry of the menu, when "Detail" is chosen, then it opens beside the tree, to read first.

## Adding a program

The owner asked for it on 2026-12-24: releasing a new version is one thing, adding the program to the database is another. The same day the
owner asked that its buttons are entered too and given to roles, and approved this section with its criteria.

A program that a release brought is one of the **product**. One that was added on the screen Programs is an **added** one, until a release brings it.

| Subject | Rule |
| --- | --- |
| Who may add | Only the system administrator, for every company at once. A company cannot |
| What is entered | The code, the main name, the URL, and the buttons. Names in other languages are entered in the menu |
| Form of the code | `{area}_{group}_{screen}`, three capital letters each, such as `ACC_OPR_INV`, and `_002` to `_099` for a further version ([ADR 0025](../02-design/decisions/0025-screen-codes.md)). No part is `NEW`. The area and the group must be ones of the product |
| Change of the code | Always, for every program, those of the product too. So can the main name, the URL, and on or off. The rights only of an added one; [buttons](buttons.md) of every one |
| Duplicates | A code that the product has built, or that was added before, is refused |
| Reserved codes | The product reserves codes for screens that are not built. The list shows them too, in grey and turned off. Their first change adds them (AC-38). Until then they cannot be deleted or put in a package; in the standard menu they can be named and moved. Adding one makes it an added program; that is no duplicate. When that one is deleted, the code is reserved again |
| Place | At the end of its group, on, and hidden until the standard menu shows it. From there it is arranged like any other |
| Who sees it | It is sold: only a company whose package has it, once the standard menu shows it. There its `ADMIN` sees it, and whoever has a role with its `read`. Until a package has it, nobody in a company sees it |
| Its page | The frontend finds it by the code. For a code that the running version has no page for, opening the program answers 404 ([rules](../02-design/frontend.md#which-page-a-program-opens)) |
| Deletion | Only of an added one that no package has. One of the product is refused: it can be turned off or hidden |
| A later release brings the same code | The program of the release takes over, with its name, its buttons and its place, and is on. The packages that had it keep it. What the administrator changed after adding it (a name, the place) goes on counting. A role keeps the buttons that the release has too |
| Log | Adding, changing and deleting are each logged |

Its rights, such as opening it. The buttons with a function are in [Buttons](buttons.md), and are given to roles in the same way:

| Subject | Rule |
| --- | --- |
| Form of the code | `{thing}:{what}`, small letters and hyphens, such as `invoice:write`. All buttons of one program begin with the same thing |
| `read` | Opening the screen. A program with buttons must have it, and any other button given to a role brings it along |
| Duplicates | A code belongs to one program only. One that another program has, or that the running version uses for anything, is refused |
| Without buttons | Allowed. Then no role can be given it, and only `ADMIN` sees it |
| Given to roles | Like any button: in the starting roles, and in the roles of a company whose package has the program. `ADMIN` has them all |
| Change | The whole list is sent. A program of the product keeps its rights: they come with the release |
| Removal | The right is gone from the next request, in every company, and the starting roles lose it. A role of a company still remembers it until that role is saved: if the same code is entered again before, the role has it again. Packages are not touched, they hold programs and not buttons |
| Effect | A button has an effect only when the version that runs has code that asks for its code. Entering one never opens a call: each call names its right in the list of the version ([ADR 0010](../02-design/decisions/0010-access-rules.md)), and no code of that list can be entered |

- **AC-17** Given a code of the right form in a group of the product, when the system administrator adds it, then it is in the list of programs and
  at the end of its group in the standard menu; given a package that has it and a standard menu that shows it, then the administrator of that company sees it, and no other company does.
- **AC-18** Given a code of a wrong form, or whose area or group does not exist, then it is refused at the code; given one that is built or was added, then it is refused as in use.
- **AC-19** Given an added program, when it is renamed, moved or turned off, then every company that has it sees that, as for a program of the product.
- **AC-20** Given an added program, when it is deleted, then it is gone from the list and every menu, or reserved as before; given one that a package has, or one of the product, then
  deleting is refused.
- **AC-21** Given an added program, when a later release brings the same code, then the application starts, the program of the release is the only one, and packages and roles keep it.
- **AC-22** Given an added program with buttons, when a starting role is given one, then a company activated later has it in that role.
- **AC-23** Given a company whose package has it, when its administrator gives a button to a role, then its users have that button, and `read`, from the next request;
  given a package without it, then the button cannot be chosen.
- **AC-24** Given the code of a button that the product or another program has, when it is entered for an added program, then it is refused; given a program of the product,
  then its rights cannot be changed.
- **AC-25** Given a button that roles have, when it is removed from its program, then nobody has it from the next request.
- **AC-26** Given a code that the product reserves for a screen that is not built, then the list of programs shows it turned off and with "No page yet", and it
  can be neither changed, deleted nor put in a package until it is added. Asked for and approved by the owner on 2026-12-24, after the others.

Not decided: whether other records, such as partners and offices, can be deleted, and what happens to one that is in use. Today they are made inactive.

## What a program is, and how it is shown

The owner described the split on 2026-12-26 and approved this section with its criteria the same day. It is built. The sections above were changed where it replaces them.

The screen **Programs** says what a screen of the application is. The **standard menu** says how it is shown. Each value is set in one of them only.

| Value | Set in | Rule |
| --- | --- | --- |
| Code, main name, buttons, on or off | Programs | The code: see "Change of a code" below. The buttons: see [Buttons](buttons.md) |
| Page | Programs | One of those that the frontend declares, such as `MDM_CMP_PTN`, or another one that a later version brings. Without one: "No page yet" |
| Name shown, names in other languages | Menu | For area, group and program alike. Without a name of its own, a program is shown with the main name from Programs |
| Icon | Menu | For area, group and program alike, from the fixed list. An area always has one, the others only when it is chosen |
| Place, order, shown or hidden | Menu | As today, for all three levels |
| Which packages have it | Packages | No column of Programs any more. The side panel of a package gets a tab with its programs as a tree, to read |

1. **A program is shown only when the menu says so.** It must be on in Programs *and* shown in the standard menu. A new one, added or brought by a release,
   starts hidden. What is shown on the day of the change stays shown. The programs for administration are always shown (rule 8).
2. Turning a program off still refuses its calls. Hiding it still only tidies the menu (rule 4).
3. **Change of a code.** Only of an added program. Packages keep it; its buttons, its rights in the starting roles and its place in the standard menu go with it. What a company itself had set in its menu for the old code does not.
   Any other code is fixed: packages, rights, bookmarks and the source of the application hold it.
4. A reserved code is turned off. The list shows it in grey with "No page yet", instead of "Not built".
5. A company's own menu gets the same: names and icons on all three levels.

- **AC-27** Given a program that is added, or that a release brings, then no menu shows it until it is shown in the standard menu; given one that was shown before
  the change, then it still is.
- **AC-28** Given a program that is shown in the standard menu, when it is turned off in Programs, then no menu shows it and its calls are refused.
- **AC-29** Given a main name changed in Programs, then the menu shows it, unless the menu has a name of its own for that program; given a name changed in the menu, then
  Programs keeps the main name.
- **AC-30** Given an icon chosen for a group or a program, then the menu of every company shows it, unless the company chose another.
- **AC-31** Given an added program, when its code is changed, then its packages, buttons, starting roles and place in the menu are kept; given one of the product,
  then the new code is shown everywhere, and packages, rights and the menu are kept as well.
- **AC-32** Given a program whose code the running version has no page for, then Programs marks its URL.
- **AC-33** Given a package, when its tab "Programs" is opened, then its programs stand there as a tree of area, group and program.

The owner asked on 2026-12-27 that a new program is typed in the table instead of a form at the side, and agreed to these points:

1. The empty line stands right below the chosen one, with the beginning of the code of that area or group. A chosen reserved code is taken over with its name.
   With nothing chosen the line stands at the end, below no group.
2. Its code says where it belongs: once saved, it is at the end of that group. A code of a group that does not exist is refused at the cell.
3. Several can wait, and are saved together with every other change.

- **AC-34** Given a chosen line of the programs, when "New" is pressed, then an empty line stands right below it; given none, then at the end; given that it is saved, then the
  program is at the end of the group that its code names.

On the same day the owner asked that the buttons can be changed on the screen, that the frontend finds the page by the code, and that the code can always be changed. The
wording of the criteria was written afterwards and waits for the owner's approval. See [the design](../02-design/menu-management.md#code-and-buttons-in-the-table).

1. The code is a cell of the table, for every program. No two programs show the same.
2. The rights of an added program are entered in its side panel once it is saved. Until [Buttons](buttons.md) was approved, that was a window over the table.

- **AC-35** Given an added program that is saved, when its rights are entered in its side panel and saved, then roles can be given them; given a wrong one, then nothing is saved and the field is marked.
- **AC-36** Given a program, when its code is changed to one that the frontend has a page for, then that page opens; given one without, then whoever opens the program gets 404.

Later that day the owner said that the code is only an internal id, and asked for a URL that leads users to the page instead of it. The wording waits for the owner's approval too.

1. The URL is a cell of the table, for every program. It is the last part of the address, such as `partners` in `/u/0/en/partners`.
2. It is shown as a link: one click opens the page in a new tab. An address with the code still opens, and turns into the one with the URL.

- **AC-37** Given a program with a URL, when it is opened, also by an address with its code, then the address shows the URL; given that the URL is changed, then the new one opens it;
  given one of another program or with a wrong form, then it is refused at the cell; given none, then the address shows the code.

The owner then asked that programs which are only reserved, such as `SAL_CTR_CTR`, can be set up in their own rows as well:

- **AC-38** Given a reserved program, when its code, name, URL, buttons or state is changed in its row and saved, then it is an added program with those values, and is on only when
  it was turned on; given that it is deleted, then the code is reserved again.

The owner saw AC-34 to AC-38 built and called them fine for now on 2026-12-27. AC-35 changed on the same day with [Buttons](buttons.md).

## Answered by the owner on 2026-12-24

1. A tenant may add areas and groups of its own. Renaming alone is often not enough, and they touch nobody else.
2. The system administrator may not open the roles of an existing tenant. It keeps to "never sees a tenant's data", and a wrong
   click would change somebody else's rights.
3. An added program is seen by a company only when the company's package has it. Shown to everybody at once, it could not be sold in one package and not in another.
4. A role that had a removed button and was not saved since gets the right again when the same code is entered anew. The right itself ends as soon as the button is removed.
