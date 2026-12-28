# Logic without a release

- **Status:** Approved by the owner on 2026-12-27. Built for partners and locations, with the tab "Logic" of Programs.
- **Technical side:** [One way to save](../02-design/decisions/0035-one-way-to-save.md)

## Goal

The system administrator adds small pieces of logic to a screen without a developer and without a new version.

## An example

Company A wants every active partner to have a tax id. Company B does not.

1. The system administrator opens Programs, chooses "Partners", and adds a rule: **before saving**, when `active` is yes and `tax id` is empty, **refuse**, with the message
   "An active partner needs a tax id". It counts for company A only.
2. A user of company A saves such a partner. Nothing is saved, and the message stands at the tax id.
3. A user of company B saves the same partner, and it is saved.

## Three kinds of logic

| Kind | Example | Who makes it |
| --- | --- | --- |
| **1. Simple rules** | Refuse, warn, fill in | The system administrator, on a screen. **This file** |
| 2. Formulas that only calculate | Amount = weight × rate | The system administrator, in a small closed language. Only when a real case needs it |
| 3. Large parts | Several currencies, tax, EDI | A developer. The system administrator sets a few named settings, such as which day's rate counts: [logic options](../02-design/decisions/0036-logic-options.md) |

So not everything is switching on and off: kind 1 is put together by the administrator, and kind 3 is built first and then only set.

## Where logic can be added

Every save has a before and an after. Logic is added there, never in the middle.

| When | What a rule can do | Now |
| --- | --- | --- |
| **Before saving** | Fill in an empty field, refuse, warn and let the user go on | The first version |
| **After saving** | Start an action from a list, such as sending a mail or telling another system | Later, with the first real case. Nothing sends mail today |

When a button can be pressed is part of [Buttons](buttons.md).

## Not included

- **Scripts or SQL typed on a screen.** They would run with the access of the application, which reaches the database of every company. No test, review
  or commit hook sees them, and an update can break them unnoticed.
- A new screen, field, table, call or kind of action: always a release.

## What a rule consists of

It is put together from lists. Only the value and the message are typed.

| Field | Rule |
| --- | --- |
| Program | One whose record declares its fields for rules |
| When | Before saving. Later also after saving, and before or after an action such as "confirm" |
| Conditions | As those of a button: a declared field, a comparison and a value. Also: the field was changed. All must be true |
| Then | One of: fill in, refuse, warn |
| Field and message | Where it is shown, and the text by language |
| Companies | All, or chosen ones |
| State | Draft, on or off |

## States and rules

1. The backend applies the rules, so a direct call and an import meet them too.
2. A rule only adds to what the source checks. It never allows what the source refuses, and gives no right.
3. Rules that fill in come first, then those that refuse or warn. So a field that was just filled in counts as filled.
4. Several rules that refuse are all shown at once, not one after the other. When one refuses, nothing is asked about warnings.
5. A rule touches only the record that is being saved, never another one.
6. Records that are already saved are not changed. They meet the rule when they are saved the next time.
7. A draft can be tried on values that are typed in, never on a record of a company. The answer says what would happen, and nothing is saved.
8. Each change makes a version. An older one can be brought back, and the log says who did it.
9. A refusal names the rule. A rule whose field the running version lacks is marked and does nothing.

## Permissions

System administrators only.

## Acceptance criteria

- **AC-1** Given a rule that is on and refuses, when a record that meets its conditions is saved, then nothing is saved and the message stands at the field, also for a direct call.
- **AC-2** Given a rule that warns, then the user can go on after a question; given one that fills in, then an empty field gets the value and a filled one stays.
- **AC-3** Given a draft, when it is tried on values that are typed in, then the result is shown and nothing changes; given that it is not on, then saving does not meet it.
- **AC-4** Given a changed rule, when an older version is brought back, then that one counts from the next save, and both changes are in the log.
- **AC-5** Given a rule about a field that the version lacks, then saving works and the rule is marked.
- **AC-6** Given a rule for company A only, when a user of company B saves the same values, then the rule does not count.
- **AC-7** Given a rule that fills in a field and one that refuses when it is empty, then the record is saved with the value.

## Answered by the owner on 2026-12-27

1. Rules begin with partners, because that screen exists.
2. A rule can count for chosen companies only, from the start. Companies differ here sooner than in their buttons, and adding it later would change every stored rule.

3. "Try it" takes values that are typed in, because a system administrator cannot see the records of companies.

## Open question

1. **Which real cases come from the work?** Two or three show whether these comparisons are enough, or whether an action after saving must come earlier.
