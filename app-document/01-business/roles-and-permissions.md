# Roles and permissions in a tenant

- **Status:** Approved (2026-12-23), except the limit by office: the third question below, the offices of a role, rule 10
  and AC-6 are kept for later and are not built now

## Goal

Each tenant decides for itself what its people may do. Its administrator creates roles, chooses the screens and buttons of
each one, and gives them to users. One tenant's roles never affect another's, even for the same customer.

## Not included

Permission on a single record or a single field, approval steps, and roles shared between tenants.

## How a right is decided

Three questions, and all must be answered yes:

| Question | Decided by | Kept in |
| --- | --- | --- |
| Did the tenant buy it? | [Package](tenants-and-subscriptions.md), system administrator | Catalog |
| May this user do it? | Roles, tenant administrator | Tenant's database |
| On this office's data? | The role's offices | Tenant's database |

## Data

| Object | Fields and rules |
| --- | --- |
| Program | A screen: code, path, names. Defined by the product, not by a tenant |
| Control | One thing on a program that can be allowed: a button, or a part of the screen. Its code is `<program>:<control>`, such as `shipment:confirm`. Defined by the product, or set as a [button](buttons.md) by the system administrator. The rights that a button needs follow from it |
| Role | Code (unique in the tenant), name, and all offices or a list of them |
| Role control | For one role and one program: the controls it has. Two roles can have different ones on the same screen |
| User | Has one or more roles. The rights are added together |

An example, one screen and three roles:

| Shipment screen | `read` | `save` | `confirm` | `cost` |
| --- | --- | --- | --- | --- |
| Operator | yes | yes | yes | |
| Accountant | yes | | | yes |
| Viewer | yes | | | |

`cost` is a part of the screen, not a button. Its data is left out of the answer, not only hidden.

## States and rules

1. A new tenant starts with `ADMIN`, `OPERATOR`, `ACCOUNTANT` and `VIEWER`. All but `ADMIN` can be changed, copied or deleted.
2. `ADMIN` has every control of the package and cannot be changed. The last active user with it cannot be removed or blocked.
3. Only controls in the package can be chosen. If the package loses one, the role keeps it without effect, so buying it
   again restores it.
4. A user can give only rights and offices that they have themselves, so nobody raises their own.
5. Any control on a program includes `read`: opening the screen.
6. A role in use cannot be deleted.
7. A change works from the user's next request, without signing in again.
8. The backend decides, by the list in [ADR 0010](../02-design/decisions/0010-access-rules.md). The screen hides what would
   be refused.
9. For each screen the backend answers the controls this user has, with their names. The screen draws those and no others.
10. A user always sees the records of their own office. The offices of a role count only on the screens that this role
    grants, so a small role never widens another screen. Partners, ports and currencies belong to no office.
11. Changes to roles and to users' roles are logged: who, when, before and after.

## Permissions

`role:read`, `role:write`, `user:read` and `user:write`. Only `ADMIN` has them at first.

## Acceptance criteria

- **AC-1** Given two tenants of one customer, when one changes `OPERATOR`, then the other's `OPERATOR` is unchanged.
- **AC-2** Given a user with two roles, then they may do what either role allows.
- **AC-3** Given a signed-in user, when a control is taken from their role, then the next call is refused.
- **AC-4** Given a control outside the package, then it cannot be chosen, and a call to it is refused.
- **AC-5** Given a user without `partner:write`, then the screen shows no save button and a direct call is refused.
- **AC-6** Given a role for the Toronto office, when its user lists or opens a Vancouver shipment, then it is not found.
- **AC-7** Given the last administrator, when somebody blocks them or takes the role away, then it is refused.
- **AC-8** Given a user who lacks a right, when they try to give it to a role or a user, then it is refused.
- **AC-9** Given two roles with different controls on one screen, then each user sees their own buttons and nothing else.
- **AC-10** Given a user without `shipment:cost`, then the answer of the call holds no cost.

## Answered by the owner on 2026-12-23

1. A user can have several roles.

## Later: the limit by office

Nothing is limited by office until shipment is more than a demo; the owner agreed on 2026-12-23. When it is built, two lessons from existing forwarding systems: check the limit in one place for all screens, or one list is
forgotten; and compare the office itself, never the first letters of its code, or similar codes see each other.

Rules 9 and 10 and the guard in rule 4 are how the first version worked.
