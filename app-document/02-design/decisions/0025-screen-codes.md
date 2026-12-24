# 0025. The code of a screen says where it is in the menu

- **Date:** 2026-12-23
- **Status:** Accepted. The owner set the form on 2026-12-23, with the examples `ACC_OPR_INV` and `OCE_MST_OEM`, and agreed on
  2026-12-24 to the details marked "ours" and to the first list of codes.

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

## First list of codes

Ours, agreed by the owner. A name here is reserved, not planned: only what the [scope](../../01-business/scope.md) names
is built.

| Area | Group | Screens |
| --- | --- | --- |
| `OCE` Ocean | `MST` Master B/L | `OCE_MST_OEM` export, `OCE_MST_OIM` import |
| | `HSE` House B/L | `OCE_HSE_OEH` export, `OCE_HSE_OIH` import |
| `AIR` Air | `MST`, `HSE` | `AIR_MST_AEM`, `AIR_MST_AIM`, `AIR_HSE_AEH`, `AIR_HSE_AIH` |
| `ACC` Accounting | `OPR` Operation | `ACC_OPR_INV` invoices, `ACC_OPR_PAY` payments |
| `MDM` Master data | `CMP` Companies | `MDM_CMP_PTN` trade partners |
| | `LOC` Places | `MDM_LOC_PRT` ports |
| | `FIN` Money | `MDM_FIN_CUR` currencies, `MDM_FIN_EXR` exchange rates |
| `ADM` Administration | `ORG` Organisation | `ADM_ORG_OFC` offices, `ADM_ORG_USR` users, `ADM_ORG_ROL` roles |
| | `LOG` History | `ADM_LOG_ACT` actions of users |

## Rejected alternatives

- **A suffix `_edit`.** The number of the record is needed anyway, so `_edit_5` says no more than `_5`. A link sent to somebody who may
  only read would also have to be another one.
- **A code of its own for list, new and edit**, such as `OEL` and `OEE`. Each screen would then be three in the menu, packages and roles.
- **A free name for each screen**, as today. Shorter, but it says nothing about the place and two teams choose the same one.
- **Version as `v2`.** Clear too, but the owner's form is digits.

## Consequences

- Built on 2026-12-24. New migrations rename the program in both kinds of database, the catalog and each tenant's. An address with `PARTNER` answers 404, what the history recorded before keeps the old code;
  the product is not released.
- The code is read by the addresses, the list of screens, packages, `X-Screen` and the tests. All change together, in one step.
- Rights keep names of their own, such as `partner:read`: one right can be needed on several screens.
