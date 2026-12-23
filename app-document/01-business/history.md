# History: who did what, and what changed

- **Status:** Draft. The owner asked on 2026-12-23 for the actions of users, each change from the old value to the new one, the
  screen, the API and the time. The rest is a proposal until the owner approves it.

## Goal

When a value is wrong, anybody who may open the record sees who changed it, when, on which screen, and what it was before.
A tenant's administrator can follow what one user did in a day, including what was refused.

An example, as the user reads it:

| Time (Toronto) | User | Screen | Action | Change |
| --- | --- | --- | --- | --- |
| 2026-12-23 09:41:07 | Nguyen An | Trade partners | Saved | Phone: `905 555 0100` → `905 555 0199` <br> Status: Active → Inactive |
| 2026-12-23 09:38:52 | Nguyen An | Trade partners | Refused: changed by somebody else | |
| 2026-12-22 16:05:30 | Tran Binh | Trade partners | Created | |

## Not included

Undoing a change, recording clicks or typing that call no API, recording searches, and history from before this is built. What
system administrators do is in the log of the [catalog](tenants-and-subscriptions.md), another database.

## Two kinds of history

| | Changes of data | Actions of users |
| --- | --- | --- |
| Answers | What happened to this record? | What did this person do? |
| One line for | Each record created, changed or deleted | Each sign-in, sign-out, and each call that writes, prints or exports |
| Refused calls | None, because nothing changed | Yes, with the reason |
| Read by | Whoever may open the record | Who holds `activity:read` |

## Data

| Field | Rule |
| --- | --- |
| Time | The server's clock, to the millisecond. Shown to the second on the clock of the reader's office |
| Who | Login id and name as they were, and the office. Work without a user is `system` |
| Screen | The program, such as `PARTNER`. Empty when the call did not come from our screens |
| API | Method and path, such as `PUT /api/partners/{id}` |
| Record | What kind, its id, and the code people know it by |
| Action | Created, changed, deleted; or signed in, signed out, saved, confirmed, printed, exported |
| Changes | For each changed field: old value, new value |
| Result | Done, or the code of the refusal. Also how long it took, and the trace id that finds it in the logs |

## States and rules

1. A change and its history are saved together or not at all.
2. Only fields that changed are listed. Saving without a change adds an action, but no change.
3. Creating keeps no values: they are on the record, or are the old value of its first change. Deleting keeps all old values.
4. Passwords, tokens and links are never recorded, neither old nor new. That a password was changed is.
5. A field that a user may not see on the screen, such as `shipment:cost`, is not in the history that they get either.
6. A failed sign-in is recorded for a login that exists. For an unknown one the text is not kept: people type passwords there.
7. Giving or taking a role or a right is a change like any other, and shows the right by name.
8. Nobody can edit or delete history in the application, administrators included.
9. "From" and "to" dates in a search are days of the reader's office.
10. Names of fields and values are shown in the reader's language, a partner by its name and not by its number.

## Permissions

Changes of a record need the right to open that record. The screen of actions needs `activity:read`, at first only `ADMIN`.

## Acceptance criteria

- **AC-1** Given a partner, when its phone is changed, then its history shows the user, time, screen, API, and old and new phone.
- **AC-2** Given a save that is refused, then the record has no new change, and the actions show the refusal and its code.
- **AC-3** Given a save that fails after the record was written, then neither the record nor a change is kept.
- **AC-4** Given a save with nothing changed, then no change is added.
- **AC-5** Given readers in Toronto and Vancouver, when both open one history, then each sees the time on their own clock.
- **AC-6** Given a password change, a sign-in and a new link, then no password, hash, token or link is anywhere in the history.
- **AC-7** Given a user without `shipment:cost`, when they read the history of a shipment, then no cost is in the answer.
- **AC-8** Given a role that loses a right, then the history names the role, the right and who took it.
- **AC-9** Given a user without `activity:read`, then the screen is not in the menu and a call is refused.
- **AC-10** Given a call made without our screens, then it is recorded with its API and an empty screen.
- **AC-11** Given two tenants, then neither sees the other's history.

## Open questions

1. Is opening a record written down too? **Recommended: no.** It is by far the most frequent action. Add it for one screen when
   there is a reason, such as prices.
2. How long is it kept? **Recommended: changes as long as the record, actions for 12 months.** The owner should check what the
   accounting rules of each country ask for.
3. Must it stand as proof against us or a tenant's own database administrator? **Recommended: not in this version.** Nobody can
   change it in the application, but somebody with the database's password can.
4. Is the network address of the user kept? **Recommended: for sign-ins only.** It is personal data, and useful only there.
5. May a person ask for their data to be removed from old values? **Recommended: decide before the first real customer**, with
   somebody who knows the law of that country.
