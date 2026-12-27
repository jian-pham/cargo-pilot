# Logic without a release

- **Status:** Draft. Asked for by the owner on 2026-12-27. Nothing of it is built.

## Goal

The system administrator adds small pieces of logic to a screen without a developer and without a new version.

## Steps

| Step | What can be set | Example | Proposal |
| --- | --- | --- | --- |
| 1 | When a button can be pressed | "Print" only when the status is confirmed | Part of [Buttons](buttons.md) |
| 2 | Rules at saving | No active partner without a tax id | **This file** |
| 3 | When something happens, do this: send a mail, call another system | Invoice confirmed: tell accounting | A file of its own, with the first business screen. The [outbox](../02-design/decisions/0004-outbox-and-edi-service.md) can carry it; nothing writes to it yet |
| 4 | Formulas in a small, closed language that can only calculate | Amount by weight and rate | Only when a real case needs it |

## Not included

- **Scripts or SQL typed on a screen.** They would run with the access of the application, which reaches the database of every company. No test, review
  or commit hook sees them, and an update can break them unnoticed.
- A new screen, field, table, call or kind of action: always a release.

## A rule at saving

It is put together from lists. Only the value and the message are typed.

| Field | Rule |
| --- | --- |
| Program | One whose record declares its fields for rules |
| When | Saving a record, or pressing one of its buttons |
| Conditions | As those of a button: a declared field, a comparison and a value. All must be true |
| Then | One of: refuse, warn and let the user go on, fill in a value when the field is empty |
| Field and message | Where it is shown, and the text by language |
| State | Draft, on or off |

## States and rules

1. The backend applies the rules, so a direct call and an import meet them too.
2. A rule only adds to what the source checks. It never allows what the source refuses, and gives no right.
3. Records that are already saved are not changed. They meet the rule when they are saved the next time.
4. A draft can be tried on an existing record. The answer says what would happen, and nothing is saved.
5. Each change makes a version. An older one can be brought back, and the log says who did it.
6. A refusal names the rule. A rule whose field the running version lacks is marked and refuses nothing.

## Permissions

System administrators only, for every company at once.

## Acceptance criteria

- **AC-1** Given a rule that is on and refuses, when a record that meets its conditions is saved, then nothing is saved and the message stands at the field, also for a direct call.
- **AC-2** Given a rule that warns, then the user can go on after a question; given one that fills in, then an empty field gets the value and a filled one stays.
- **AC-3** Given a draft, when it is tried on a record, then the result is shown and nothing changes; given that it is not on, then saving does not meet it.
- **AC-4** Given a changed rule, when an older version is brought back, then that one counts from the next save, and both changes are in the log.
- **AC-5** Given a rule about a field that the version lacks, then saving works and the rule is marked.

## Open questions

1. **Where to begin?** Proposed: partners, because that screen exists. For example: an active partner must have a tax id.
2. **For every company, or can a rule be for one company only?** Proposed: every company at first. Companies will differ here sooner than in their buttons, so the table should
   allow a company from the start.
3. **Which real cases come from the work?** Two or three show whether these comparisons are enough, or whether step 3 must come earlier.
