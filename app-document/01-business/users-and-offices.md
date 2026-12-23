# Users and offices of a tenant

- **Status:** Draft. Everything here is a proposal until the owner approves it.

## Goal

A tenant runs itself. Its administrator opens offices, adds people, puts each in an office, gives them roles, and blocks
those who leave, without asking the system administrator. What a role may do is in [its own file](roles-and-permissions.md).

## Not included

Resetting a forgotten password by e-mail, single sign-on, and importing users from a file.

## Data

| Object | Fields and rules |
| --- | --- |
| Office | Code (unique in the tenant, never changes), name, time zone (mandatory, a name such as `America/Toronto`), active |
| User | Login id (unique in the tenant, never changes), name, one office, one or more roles, language, active |

## States and rules

1. A user belongs to exactly one office, and reads every time on its clock
   ([ADR 0014](../02-design/decisions/0014-time-and-office-time-zone.md)).
2. A tenant [starts](tenants-and-subscriptions.md) with one office and one administrator. There can be several administrators:
   each is a user with the role `ADMIN`.
3. A new user gets a link, shown once to the administrator, who passes it on. It works once, for 24 hours, and lets the user
   choose a password.
4. An administrator can make a new link for somebody who forgot the password. Nobody else ever sees or chooses a password.
5. Users and offices are never deleted, because records name them. They are made inactive.
6. Making a user inactive ends all of their sign-ins: their next request is refused.
7. An office with active users cannot be made inactive. Move the users first.
8. Active users count towards the limit of the package. Inactive ones do not.
9. In the read-only days after a subscription ends, a user can still be made inactive and a password still be changed.
10. Moving a user to another office changes the clock they see and the records they reach, from their next request.
11. Every change here is logged: who, when, before and after.

## Permissions

`office:read` and `office:write`, besides `user:read` and `user:write`. Only `ADMIN` has them at first.

## Acceptance criteria

- **AC-1** Given an administrator, when they add a user with an office and a role, then that user opens the link, chooses a
  password, signs in and sees the menu of the role. The same link does not work again.
- **AC-2** Given users in Toronto and Vancouver, when both open one record, then each reads its time on their own office's clock.
- **AC-3** Given a signed-in user, when they are made inactive, then their next request is refused.
- **AC-4** Given an office with an active user, when somebody makes it inactive, then it is refused.
- **AC-5** Given a time zone written `-5`, when an office is saved, then it is refused.
- **AC-6** Given a tenant at its limit of users, when one is made inactive, then another can be added.
- **AC-7** Given a user without `user:write`, when they call it directly, then it is refused.
- **AC-8** Given any answer or log line, then it holds no password, and no link except in the one answer that makes it.

## Open questions

1. Can one user work for several offices? The owner said one. **Recommended: keep one**; a role can still open the records of
   other offices.
2. Does a user need an e-mail address? **Recommended: yes, optional**, so that resetting a password by e-mail can come later.
