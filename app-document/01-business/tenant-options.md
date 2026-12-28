# Options of a tenant

- **Status:** Approved (2026-12-24)

## Goal

Customers work in different ways, so each tenant has options of its own. Its administrator sets them, without asking the system
administrator and without a change in the program.

The owner said on 2026-12-24:

- Each customer has options of its own, and the tenant's highest administrator sets them.
- What was set is kept in a configuration file, and each screen can load its options from it.
- The file is backed up every week and every month.
- There is a general level that every screen follows, and a level for each screen that goes before it. Popups have the same.
- They act mostly on forms, data grids and what is shown. Many screens are set apart and still have points in common.

The owner approved the rest as it is written here.

## Not included

- What a tenant bought: that is its [package](tenants-and-subscriptions.md), set by the system administrator.
- What a person may do: that is a [role](roles-and-permissions.md).
- What one person prefers, such as language or theme.
- Options that a tenant invents, and formulas or scripts.
- How the system calculates or decides, such as the way of VAT. Those are [logic options](../02-design/decisions/0036-logic-options.md): the system administrator sets them,
  and the tenant only sees them (owner, 2026-12-28).

## Data

| Object | Fields and rules |
| --- | --- |
| Option | Code, names, kind (yes or no, one of a list, number, text), allowed values, default, the program it belongs to. Defined by the product |
| Value | Tenant's own value of one option. Kept in the tenant's database, and only when it differs from the default |
| Configuration file | All options of one tenant with their values, in sections by screen. Has a version number, and who saved it and when. Holds no password |
| Backup | A copy of the configuration file: weekly or monthly, with its date |

## States and rules

1. An option without a value has its default, so a new tenant works without setting anything.
2. One tenant's values never affect another's, even for the same customer.
3. A value outside the allowed ones is refused.
4. A change works from the next request, without signing in again. It does not change records that are already saved.
5. An option can only narrow or arrange what the package and the roles allow. It never gives a right.
6. An option of a program outside the package is not shown. Its value stays, so buying the program again restores it.
7. Every change is logged: who, when, before and after.
8. Saving makes a new version of the options. The configuration file is written from them when it is asked for, and is never half true.
9. A screen loads only its own section, from the options themselves and not from a file, which could only be older.
10. A backup is made every week and every month, for each tenant by itself. The last 8 weekly and 12 monthly ones are kept.
11. The administrator can see the backups, compare one with today's values, and restore it. Restoring is a change like any other:
    it is checked, logged, and makes a new version. What the product no longer has is left out and named.
12. The administrator can download the file and load it again. A file of another tenant, or with an unknown option, is refused
    with the reason, and nothing is changed.

13. A value can be set for the whole application, for a subject that several screens share, for one screen, or for one popup. The nearest
    to the user's work wins; without one, the next counts. How: [design](../02-design/settings.md).
14. Whoever may change an option sees where its present value comes from, and which screens a change reaches.

## Permissions

`option:read` and `option:write`. Only `ADMIN` has them at first.

## Acceptance criteria

- **AC-1** Given two tenants of one customer, when one changes an option, then the other's is unchanged.
- **AC-2** Given a new tenant, when nothing was set, then every option has its default.
- **AC-3** Given a signed-in user, when the administrator changes an option, then the user's next request follows it.
- **AC-4** Given a user without `option:write`, when they call the change directly, then it is refused.
- **AC-5** Given a value outside the allowed ones, when it is saved, then it is refused and the old value stays.
- **AC-6** Given a changed option, then the log shows who changed it, when, and both values.
- **AC-7** Given a saved change, when a screen is opened, then it loads its section of the new version and no other section.
- **AC-8** Given a tenant with changed options, when a week or a month ends, then there is a backup with its date.
- **AC-9** Given a backup, when the administrator restores it, then the options are as on that date, and the log shows the restoring.
- **AC-10** Given a file with an unknown option or a wrong value, when it is loaded, then it is refused and nothing changes.

- **AC-11** Given a general value and another one for a screen, then that screen has its own and every other screen the general one.
- **AC-12** Given two screens that share a subject, when its value is changed, then both follow, except one that has its own value.
- **AC-13** Given a popup without a value of its own, then it has that of the screen that opened it.
- **AC-14** Given a user who is typing, when the administrator changes the screen, then the open form stays as it is.

## Answered by the owner on 2026-12-24

1. No option comes before a screen needs one. The first real examples are still to be named.
2. An office cannot differ from its tenant, until a real case appears.
3. The system administrator neither sees nor changes the values. Said on 2026-12-28: this is about the options of this file, not about logic options.
4. The highest administrator of a tenant is the role `ADMIN`. There is no further level.
5. The database is the original. The file is made from it when it is asked for, and screens load their section from the database.
6. 8 weekly and 12 monthly backups are kept.
7. A backup holds only the options. The backup of a whole database belongs to [operations](../06-operations/README.md).
