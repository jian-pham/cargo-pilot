# Roles and controls: design

- **Status:** Draft. Its business file is not approved, so nothing here may be built yet.
- **Business:** [Roles and permissions](../01-business/roles-and-permissions.md)
- **Module:** `platform`

## Tables

| Table | Columns, besides those of `BaseEntity` | Protects |
| --- | --- | --- |
| `program_control` | `program_code` → `program`, `code` such as `confirm`, `name_en`, `name_vi`, `sort_order`. Unique together | Only controls of the product can be given |
| `role` | Add `system` | `ADMIN` cannot be changed or deleted |
| `role_permission` | Now with a key to `program_control` | No right to something that does not exist |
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

## Risks

- One more query for each call. Measure it first; a short cache would delay taking a right away.
- An administrator who removes their own rights. Rule 2 of the business file covers the last one.

## Tasks

- [ ] 1. Controls and their names, with a migration (AC-5)
- [ ] 2. Permissions from the database instead of the token (AC-3)
- [ ] 3. Calls for roles and controls, with the rules of who may give what (AC-1, AC-7, AC-8)
- [ ] 4. Calls for users
- [ ] 5. Limit by package (AC-4)
- [ ] 6. Screens
