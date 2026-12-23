# 0025. The code of a screen says where it is in the menu

- **Date:** 2026-12-23
- **Status:** The owner set the form on 2026-12-23, with the examples `ACC_OPR_INV` and `OCE_MST_OEM`. The details marked "ours" are a proposal. Not built: the one
  screen of today is still `PARTNER`.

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

2. Three capital letters for each part, as in the owner's `OCE_MST_OEM`. **Ours:** three digits from `002` to `099` for the version. The screen without a version is the first.
   No part is `NEW`. `_new` in an address is in small letters, so it is seen at once that it is no part of the code.
3. **A record or a new one is added at the end, as before** ([ADR 0013](0013-addresses.md)):

| Address | Opens |
| --- | --- |
| `/u/0/en/ACC_OPR_INV` | The list |
| `/u/0/en/ACC_OPR_INV_5` | Invoice 5 |
| `/u/0/en/ACC_OPR_INV_new` | A new invoice |
| `/u/0/en/ACC_OPR_INV_002` | The list of version 2 |
| `/u/0/en/ACC_OPR_INV_002_5`, `/u/0/en/ACC_OPR_INV_002_new` | Invoice 5, or a new one, in version 2 |

   A version starts with 0 and the number of a record never does, so `_002` and `_2` cannot be confused.
4. A code never changes once a customer uses it: bookmarks, packages, rights and history hold it. So a screen that moves in
   the menu keeps its code.
5. The areas and groups have the same short codes in `menu_area` and `menu_group`. A group's code is unique in its area only.
   A test compares each screen's code with the group it is in when it is added, and checks the form.
6. **Trade partners becomes `MST_CMP_PTN`**: master data, companies, partner. Ours, to be confirmed.

## Rejected alternatives

- **A free name for each screen**, as today. Shorter, but it says nothing about the place and two teams choose the same one.
- **Version as `v2`.** Clear too, but the owner's form is digits.

## Consequences

- New migrations rename the program in both kinds of database, the catalog and each tenant's. An address with `PARTNER` answers 404;
  the product is not released.
- The code is read by the addresses, the list of screens, packages, `X-Screen` and the tests. All change together, in one step.
- Rights such as `partner:read` keep their names until roles are built, and then follow the code, as in `MST_CMP_PTN:read`.
