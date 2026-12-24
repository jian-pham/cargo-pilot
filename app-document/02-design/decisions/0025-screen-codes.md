# 0025. The code of a screen says where it is in the menu

- **Date:** 2026-12-23
- **Status:** Accepted, built. The owner set the form on 2026-12-23, with the examples `ACC_OPR_INV` and `OCE_MST_OEM`, and agreed on
  2026-12-24 to the details marked "ours".

## Context

A screen has one code. It is in the address, in the tab, in the packages, in the rights and in the history. `PARTNER` does not say
where the screen is, and with a hundred screens such short names collide.

## Decision

1. **The form is `{area}_{group}_{screen}`, and `_{version}` only when there is one.** The first three are the levels of the
   [menu](../menu.md).

| Part | Example | Code |
| --- | --- | --- |
| Area, the parent module | Accounting | `ACC` |
| Group, the child module | Operation | `OPR` |
| Screen | Invoice | `INV` |
| Version, optional | Second version of the screen | `002` |
| Together | | `ACC_OPR_INV`, `ACC_OPR_INV_002` |

2. Three capital letters for each part, as in the owner's `OCE_MST_OEM`. **Ours:** three digits from
   `002` to `099` for the version. The screen without a version is the first.
   No part is `NEW`. `_new` in an address is in small letters, so it is seen at once that it is no part of the code.
3. **What is done on the screen is a suffix, in small letters.** The owner asked for suffixes and left the choice to us.

| Suffix | Is | Example | State |
| --- | --- | --- | --- |
| None | The list | `OCE_MST_OEM` | Built |
| `_new` | A new record | `OCE_MST_OEM_new` | Built |
| `_{number}` | One record, to read and edit | `OCE_MST_OEM_5` | Built |
| `_new?from={number}` | A new record that starts as a copy | `OCE_MST_OEM_new?from=5` | Built, for roles |
| `_{number}_print` | The printed form of a record | `OCE_MST_OEM_5_print` | Planned |

   With a version the suffix comes after it: `OCE_MST_OEM_002_5`, `OCE_MST_OEM_002_new`. A version starts with 0 and the number of a
   record never does, so `_002` and `_2` cannot be confused.

   **Reading and editing are one address.** Who may save sees the Save button, who may not sees the same page without it. The
   suffix gives no right: the backend decides by the controls of the role. In packages, rights and history stands the code
   without a suffix; the history says separately what was done.
4. A code never changes once a customer uses it: bookmarks, packages, rights and history hold it. So a screen that moves in
   the menu keeps its code.
5. The areas and groups have the same short codes in `menu_area` and `menu_group`. A group's code is unique in its area only.
   A test compares each screen's code with the group it is in when it is added, and checks the form.
6. **Trade partners becomes `MDM_CMP_PTN`**. Master data is `MDM` and not `MST`, which is a master B/L in `OCE_MST_OEM`.

## The list

The owner asked on 2026-12-24 for the whole list at once: 286 screens in 38 groups and 11 areas. Migration `V12__all_screens.sql` of
`platform` holds it, and it is written nowhere else. The names and the grouping are ours. A code in it is reserved, not planned: only
what the [scope](../../01-business/scope.md) names is built.

- **A screen that is not built has no permission.** Only a role of the system has it. It is hidden until an administrator shows it (2026-12-24), and opens a page that says so. The
  migration that comes with the screen sets the permission. It is not in the catalog either, so no package can sell it.
- **Export and import** start with `E` and `I` where one group has both, as in `OCE_MST_EPO` and `OCE_MST_IPO`. The two letters after it
  mean the same in ocean and air. The bills themselves keep the names of the trade: `OEM`, `OIM`, `AEH`.
- Payments are `ACC_BNK_PAY`, not `ACC_OPR_PAY` as first proposed. `MDM_LOC_PRT` ports and `MDM_FIN_CUR` currencies stay reserved.

## Rejected alternatives

- **A suffix `_edit`.** The number of the record is needed anyway, so `_edit_5` says no more than `_5`. A link sent to somebody who may
  only read would also have to be another one.
- **A code of its own for list, new and edit**, such as `OEL` and `OEE`. Each screen would then be three in the menu, packages and roles.
- **A free name for each screen**, as today. Shorter, but it says nothing about the place and two teams choose the same one.
- **Version as `v2`.** Clear too, but the owner's form is digits.

## Consequences

- New migrations renamed `PARTNER` in both kinds of database, the catalog and each tenant's. Its address answers 404; the product is
  not released. The history keeps `PARTNER` on what was done before.
- The menu of an administrator is long before the screens exist. This must end before a customer signs in.
- The code is read by the addresses, the list of screens, packages, `X-Screen` and the tests. All change together, in one step.
- Rights keep names of their own, such as `partner:read`: one right can be needed on several screens.
