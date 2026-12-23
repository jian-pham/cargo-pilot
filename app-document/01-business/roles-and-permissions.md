# Roles and permissions in a tenant

- **Status:** Draft. Everything here is a proposal until the owner approves it.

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
| Action | A right on a program: `partner:read`, `partner:write`, `shipment:confirm`. Defined by the product |
| Role | Code (unique in the tenant), name, its actions, and all offices or a list of them |
| User | Has one or more roles. The rights are added together |

## States and rules

1. A new tenant starts with `ADMIN`, `OPERATOR`, `ACCOUNTANT` and `VIEWER`. All but `ADMIN` can be changed, copied or deleted.
2. `ADMIN` has every action of the package and cannot be changed. The last active user with it cannot be removed or blocked.
3. Only actions in the package can be chosen. If the package loses one, the role keeps it without effect, so buying it
   again restores it.
4. A user can give only rights that they have themselves, so nobody raises their own.
5. Any action on a program includes reading it.
6. A role in use cannot be deleted.
7. A change works from the user's next request, without signing in again.
8. The backend decides. The screen only hides buttons that would be refused.
9. Changes to roles and to users' roles are logged: who, when, before and after.

## Permissions

`role:read`, `role:write`, `user:read` and `user:write`. Only `ADMIN` has them at first.

## Acceptance criteria

- **AC-1** Given two tenants of one customer, when one changes `OPERATOR`, then the other's `OPERATOR` is unchanged.
- **AC-2** Given a user with two roles, then they may do what either role allows.
- **AC-3** Given a signed-in user, when an action is taken from their role, then the next call is refused.
- **AC-4** Given an action outside the package, then it cannot be chosen, and a call to it is refused.
- **AC-5** Given a user without `partner:write`, then the screen shows no save button and a direct call is refused.
- **AC-6** Given a role for the Toronto office, when its user lists or opens a Vancouver shipment, then it is not found.
- **AC-7** Given the last administrator, when somebody blocks them or takes the role away, then it is refused.
- **AC-8** Given a user who lacks a right, when they try to give it to a role or a user, then it is refused.

## Open questions

1. Limit by office from the first version? **Recommended: put the office on shipments and roles now, build the limit with
   shipment.** Adding the office to existing records later is the expensive part.
2. Can one user have several roles? **Recommended: yes.** Today a user has exactly one.
3. Do roles of one user on different offices add up separately? **Recommended: yes**: operator in Toronto and viewer in
   Vancouver means writing in Toronto only.
