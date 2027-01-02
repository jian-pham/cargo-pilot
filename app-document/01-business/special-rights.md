# Special rights of a role

- **Status:** Draft
- **Would change:** [Roles and permissions](roles-and-permissions.md), where "permission on a single record" is not included

## Goal

A company decides which roles may do something sensitive that depends on the record, such as changing an invoice after it was issued. Its administrator ticks that on the
screen of roles, where the screens and buttons of a role are ticked already. A developer names the right once, and every screen and function can ask for it.

## Not included

- Which offices a role sees ([later](roles-and-permissions.md#later-the-limit-by-office)).
- Hiding a part of a screen, such as the cost. That is approved already and not built.
- A right for one user without a role, and approval by a second person.

## Three kinds of permission

| Kind | Question | Example | State |
| --- | --- | --- | --- |
| Screen | May this role open it? | Invoices | Built |
| Button | May this role press it? | Save, Confirm | Built |
| **Special right** | May this role do it **although the record is in this state**? | Change an order that was issued | This file |

## Data

| Field of a special right | Rule |
| --- | --- |
| Code | `<subject>:<what>`, such as `demo-order:edit-issued`. Fixed by the product |
| Name and help | By language. Says what the role may do, never what it may not |
| Subject | Where it stands on the screen of roles, such as Accounting. It belongs to no single screen |

## States and rules

1. The product defines the special rights. A company, or a system administrator, only gives them to roles.
2. A right only ever **allows**. Without it the usual limit counts. There is none that forbids: with several roles nobody could tell which one wins.
3. A user with several roles has a right when one of them has it.
4. `ADMIN` has all. Any other role starts without, also when a release adds one.
5. The same right counts on every screen, in a form, in a table and for a direct call.
6. It opens no screen and no button. Whoever may not save an order cannot change an issued one either.
7. Without the right the save is refused at the field, together with all else that is wrong. The screen shows the record as read only.
8. A call without a user, such as a nightly job, has no special right.
9. Nobody can give a right that they do not have. Giving and taking one is logged, and works from the next request.
10. An [option](tenant-options.md) never asks for a right. An option says how the company works, a right who may do something. Otherwise two users would save two amounts for one record.

## Permissions

`role:read` to see them, `role:write` to give them, as for screens and buttons.

## The first one, to try it

`demo-order:edit-issued`: change a demo order that was issued. Today nobody can. A cancelled order stays closed for everybody, and an issued one still cannot be deleted.

## Acceptance criteria

- **AC-1** Given the screen of roles, then the special rights stand in a section of their own, and ticking one and saving gives it to the role.
- **AC-2** Given an issued order and a user without the right, when it is saved from the form, from the table or by a direct call, then it is refused at the field and nothing is saved.
- **AC-3** Given the same order and a user with the right, when it is saved, then it is saved and keeps its invoice number.
- **AC-4** Given a user whose right was just taken away, when they save again without signing in again, then it is refused.
- **AC-5** Given a user with the right and without `demo-form:write`, when they call the save, then it is refused.
- **AC-6** Given a user with `role:write` and without the right, when they give it to a role, then it is refused.
- **AC-7** Given two roles of which one has the right, then a user with both has it.
- **AC-8** Given a cancelled order, then also a user with the right cannot change it.

## Open questions

1. **Is yes or no enough, or are levels needed**, such as level 1 to 3 for payments? Recommended: yes or no. Levels can be several rights, such as "see all payments".
2. **Are they sold with a package?** Recommended: no. Every company has all of them; a right for a screen that was not bought does nothing.
3. **Which roles of a new company start with the demo right?** Recommended: only `ADMIN`.
