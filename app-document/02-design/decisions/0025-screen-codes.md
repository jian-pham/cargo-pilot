# 0025. The code of a screen says where it is in the menu

- **Date:** 2026-12-23
- **Status:** The owner set the form and the example on 2026-12-23. The details marked "ours" are a proposal. Not built: the one
  screen of today is still `PARTNER`.

## Context

A screen has one code. It is in the address, in the tab, in the packages, in the rights and in the history. `PARTNER` does not say
where the screen is, and with a hundred screens such short names collide.

## Decision

1. **The form is `{area}_{group}_{screen}`, and `_{version}` only when there is one.** The first three are the levels of the
   [menu](../menu.md).

| Part | Example | Code |
| --- | --- | --- |
| Area, the parent module | Accounting | `acc` |
| Group, the child module | Operation | `opr` |
| Screen | Invoice | `inv` |
| Version, optional | Second version of the screen | `002` |
| Together | | `acc_opr_inv`, `acc_opr_inv_002` |

2. **Ours:** three small letters for each part, and three digits from `002` to `099` for the version. The screen without a version is the first.
   No part is `new`.
3. **A record or a new one is added at the end, as before** ([ADR 0013](0013-addresses.md)):

| Address | Opens |
| --- | --- |
| `/u/0/en/acc_opr_inv` | The list |
| `/u/0/en/acc_opr_inv_5` | Invoice 5 |
| `/u/0/en/acc_opr_inv_new` | A new invoice |
| `/u/0/en/acc_opr_inv_002` | The list of version 2 |
| `/u/0/en/acc_opr_inv_002_5`, `/u/0/en/acc_opr_inv_002_new` | Invoice 5, or a new one, in version 2 |

   A version starts with 0 and the number of a record never does, so `_002` and `_2` cannot be confused.
4. A code never changes once a customer uses it: bookmarks, packages, rights and history hold it. So a screen that moves in
   the menu keeps its code.
5. The areas and groups have the same short codes in `menu_area` and `menu_group`. A group's code is unique in its area only.
   A test compares each screen's code with the group it is in when it is added, and checks the form.
6. **Trade partners becomes `mst_cmp_ptn`**: master data, companies, partner. Ours, to be confirmed.

## Rejected alternatives

- **A free name for each screen**, as today. Shorter, but it says nothing about the place and two teams choose the same one.
- **Version as `v2`.** Clear too, but the owner's form is digits.

## Consequences

- New migrations rename the program in both kinds of database, the catalog and each tenant's. An address with `PARTNER` answers 404;
  the product is not released.
- The code is read by the addresses, the list of screens, packages, `X-Screen` and the tests. All change together, in one step.
- Rights such as `partner:read` keep their names until roles are built, and then follow the code, as in `mst_cmp_ptn:read`.
