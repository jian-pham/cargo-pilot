# Roles and controls: design

- **Status:** Approved (2026-12-23)
- **Business:** [Roles and permissions](../01-business/roles-and-permissions.md)
- **Since 2026-12-27:** a control can also be a button that the system administrator set. What it brings along is in [Buttons](buttons.md#how-a-role-comes-in)
- **Module:** `platform`

## Tables

| Table | Columns, besides those of `BaseEntity` | Protects |
| --- | --- | --- |
| `program_control` | `program_code` → `program`, `code` such as `confirm`, `name`, `names` by language ([ADR 0028](decisions/0028-names-by-language.md)), `sort_order`. Unique together | Only controls of the product can be given |
| `role` | Add `system` | `ADMIN` cannot be changed or deleted |
| `role_permission` | Now with a key to `program_control`. Gone again since programs can be [added](menu-management.md#added-programs-proposal): the service checks instead | No right to something that does not exist |
| `user_role` | `user_id`, `role_id` | Replaces `role_code` on the user, if several roles are approved |

## Calls

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET, POST | `/api/roles` | `role:read`, `role:write` | List, create |
| GET, PUT | `/api/roles/{id}/controls` | `role:read`, `role:write` | The table of screens and controls of one role |
| GET, POST, PUT | `/api/users` | `user:read`, `user:write` | The tenant administrator's users |

`GET /api/context` also answers, for each program, the controls this user has.

Refusals: `roleIsSystem`, `roleInUse`, `lastAdministrator`, `notYoursToGive`, `notInPackage`, each 409.

## How a call is checked

1. The token says who, not what they may do. Permissions leave the token.
2. `common` asks a `PermissionLookup` that `platform` implements. It reads the roles from the tenant's database.
3. The result is limited to the programs in the tenant's package, which `catalog` answers through its `api`.

A change therefore works from the next request.

## As built

- **A control has its full code**, such as `partner:write`, in `program_control.code`, and that is the permission. Its program is a
  column beside it, because the two differ: `activity:read` is on `ADM_LOG_ACT`. The program is null while there is no screen;
  the migration that adds the screen sets it.
- **`ADMIN` has no rows in `role_permission`.** `system` means every control, so a control that a release adds needs none.
- `user_role` holds the two numbers only, like `role_permission`. The history shows it as the list `roles` of the user.
- **Two calls more:** PUT and DELETE `/api/roles/{id}`, to rename and delete, which rules 1 and 6 of the business file ask for. A copy is
  a new role with the controls of another.
- **`notInPackage` is 403**, not 409. The code exists already for a call outside the package, and one code has one status.
- **Rule 4 also covers links and coming back.** Whoever makes a link for a user can sign in as that user, and making somebody active
  again gives back all their rights. Both are refused with `notYoursToGive` when the user has more rights than the caller. Only an `ADMIN`
  gives `ADMIN`. Taking a right away needs no more than `role:write` or `user:write`.
- The office and its clock come with the rights, from the same query, so a move works from the next request too.
- After the end of a subscription roles and users are read only. Making a user inactive and making a link still work
  ([users](../01-business/users-and-offices.md), rule 9).
- The most active users of a package is checked when one is added or made active again. `userLimitReached`, 409.

## Risks

- One more query for each call. Measured on 2026-12-24 with `CallCostTest` on a developer's machine, opening one partner, one call after
  the other: a median of 4.7 ms before and 7.0 ms after. Not measured: many users at once, and a company with hundreds of controls.
  There is no cache, because a short one would delay taking a right away.
- An administrator who removes their own rights. Rule 2 of the business file covers the last one.

## Tasks

- [x] 1. Controls and their names, with a migration (AC-5)
- [x] 2. Permissions from the database instead of the token (AC-3)
- [x] 3. Calls for roles and controls, with the rules of who may give what (AC-1, AC-7, AC-8)
- [x] 4. Calls for users (users AC-1, AC-3, AC-6 to AC-8)
- [x] 5. Limit by package (AC-4)
- [x] 6. Screens draw the controls of `GET /api/context` (AC-5, AC-9). `can` of `ScreenProps` answers for one. A refusal with 403 asks
  for the context again, so a button goes when its right does
- [x] 7. Screens of roles and users, as in [the design](administration-screens.md)
