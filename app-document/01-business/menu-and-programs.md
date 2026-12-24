# Menu, programs and who sees them

- **Status:** Approved (2026-12-24). The owner asked on 2026-12-23 for the three screens Master Menu, Program Management and Menu
  Role Management, set by both the system administrator and the tenant administrator, and agreed to the rest. The last section,
  "Index, names and arranging", was written afterwards and is a **proposal that waits for approval**.

## Goal

The menu can be arranged without a developer. The system administrator sets what every tenant starts from; a tenant's administrator
fits it to their own company and decides which role sees what.

## The three screens

| Screen | System administrator, for all tenants | Tenant administrator, for their own tenant |
| --- | --- | --- |
| **Program Management** | The list of all programs with their buttons: names in both languages, and on or off | Reads the programs the tenant has bought |
| **Master Menu** | The standard menu: areas, groups, the place and order of each program | The same tree, changed for this tenant: name, order, place, hidden |
| **Menu Role Management** | The rights that the starting roles of a *new* tenant get | Which programs and buttons each role has, by the rules in [Roles](roles-and-permissions.md) |

## Not included

Adding a program on a screen: a program is a screen that a developer wrote. A menu for a single user, favourites, and links to
other sites.

## Data

| Object | Fields and rules |
| --- | --- |
| Area, group | Code (unique, never changes), names in English and Vietnamese, order; an area also an icon from a fixed list |
| Program | Code and buttons come from the code. Names, group, order, and on or off can be set |
| Change of a tenant | Only what differs from the standard: a name, an order, a group, hidden |

## States and rules

1. The menu always has three levels: area, group, program.
2. A tenant's own setting wins over the standard. What it did not touch follows the standard, also when that changes later.
3. "Back to standard" removes the tenant's setting of one entry or of the whole menu.
4. Hiding tidies the menu and is **not** a right. Only a role or the package refuses a call.
5. A program that the system administrator turns off is out of every menu, and its calls are refused, until it is on again. Its data
   and the rights of roles stay. The programs for administration cannot be turned off.
6. A program is seen when it is on, in the package, given by a role, and not hidden.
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

## Index, names and arranging (proposal)

The owner asked for these points on 2026-12-24, and they are built. How they are worded here, and the criteria, wait for approval.

1. **Index.** Each entry has an index in its level that starts at 1. The menu, the programs and both lists follow it. It is counted, not
   typed into a table: two entries never have the same one, and moving one shifts the others.
   The list of programs shows it behind those of the levels above, as 7.1.3. The menu has no column for it, because the tree shows the order.
   Programs are shown as a tree too, below their area and group.
2. **Main name and other names.** Every area, group and program has one main name, and may have names in other languages. A user sees
   the name in the language they chose, and the main name when there is none for that language. A new language needs no change of the tables.
   This replaces "names in English and Vietnamese" above.
3. **Programs.** The system administrator turns a program on or off in its row. Only turning it off asks first. One of administration is locked (rule 5).
4. **Between the lists.** A program leads to its place in the menu, and an entry of the menu leads to its program.
5. **Arranging.** A row is dragged to another place of its level, or into another area or group, and that is saved at once. "Move up" and "Move
   down" do the same without a mouse.
6. **New area or group.** It is typed in a row of the tree. With an area chosen it is a group in it, with a group or program chosen a group
   right below that group, and with nothing chosen an area at the end.
7. **What was changed here** is not shown in a column: it helps only developers. "Back to standard" is offered on exactly those rows.

- **AC-10** Given a program with a name in Vietnamese only, then a reader in Vietnamese sees that name and any other reader the main name.
- **AC-11** Given a program whose index is changed to 1, then it is the first of its group, in the menu and in the list of programs.
- **AC-12** Given a program in the list, when the administrator chooses its place in the menu, then the menu opens with it, and the way back leads to
  the program.
- **AC-13** Given a program that is on, when it is turned off in its row, then a question comes first; turning it on asks nothing.
- **AC-14** Given a chosen area, when a new entry is added, then a row to type in appears in that area; with nothing chosen it is a new area at the end.
- **AC-15** Given a program that is dragged into another group, then it stands there after the page is loaded again.
- **AC-16** Given an entry of the menu, when "View" is chosen, then it opens beside the tree, to read first.

Not decided: whether other records, such as partners and offices, can be deleted, and what happens to one that is in use. Today they are made inactive.

## Answered by the owner on 2026-12-24

1. A tenant may add areas and groups of its own. Renaming alone is often not enough, and they touch nobody else.
2. The system administrator may not open the roles of an existing tenant. It keeps to "never sees a tenant's data", and a wrong
   click would change somebody else's rights.
