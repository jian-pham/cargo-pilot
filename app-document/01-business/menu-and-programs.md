# Menu, programs and who sees them

- **Status:** Draft. The owner asked on 2026-12-23 for the three screens Master Menu, Program Management and Menu Role
  Management, set by both the system administrator and the tenant administrator. Everything else here is a proposal.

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

## Open questions

1. May a tenant add areas and groups of its own? **Recommended: yes for both.** Renaming alone is often not enough, and they
   touch nobody else.
2. May the system administrator open the roles of an existing tenant? **Recommended: no.** It keeps to "never sees a tenant's
   data", and a wrong click would change somebody else's rights.
