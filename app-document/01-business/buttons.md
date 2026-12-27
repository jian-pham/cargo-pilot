# Buttons of a program, and logic without a release

- **Status:** Draft. Asked for by the owner on 2026-12-27. Nothing of it is built.

## Goal

The system administrator sets the buttons of a screen without a developer: what each one calls, how it looks, who has it and when it can be
pressed. Later, small pieces of logic are set in the same way.

## What there is today

The "buttons" on the screen Programs are only **rights**, such as `partner:write`. One right stands for several buttons (New, Edit and Save).
Label, icon, place, function and condition of every button are in the source of its page.

## Not included

- Writing a new function on a screen. The source declares functions; the screen chooses from them.
- New, Save, Discard, Cancel and Delete of a table or form. They belong to editing itself and look the same on every screen.
- Settings of a single user.

## Data

A right and a button become two things. A right says who may; a button says what is drawn.

| Field of a button | Rule |
| --- | --- |
| Id | Unique in its program, such as `password-link`. Fixed once saved |
| Function | One that the page declares, or a general one: "open a program", with the program to open. Never a name or address typed freely |
| Right | One of the program's rights. At first the one its function needs |
| Label, other languages, icon | Icon from the fixed list. The label is needed, unless there is an icon and a description |
| Style | Main, normal or dangerous. At most one main button in a place |
| Place | Above the list, in the side panel, or in the menu of a row. The function says which are possible |
| Group and order | Buttons of one group stand together, or open from one button as a menu |
| Shown | Off removes it for everybody |
| Enabled when | Conditions, see rule 4 |
| Otherwise | Grey with a reason, or hidden |

## States and rules

1. Roles get **rights**, as today, not buttons. A user sees a button when a role gives them its right.
2. A setting never opens anything. The backend checks the right of the call itself, whatever the button says ([ADR 0010](../02-design/decisions/0010-access-rules.md)).
   A button cannot ask for less than its function needs.
3. A right that no call asks for only hides the button. To really refuse the call, a release must name that right.
4. A condition is a field that the page declares, a comparison (is, is not, is one of, is empty, is not empty) and a value. All must be true. What the function itself refuses,
   such as a link for an inactive user, stays refused.
5. A page brings its buttons with it. A setting holds only what differs, and "back to standard" removes it.
6. A function that the running version does not have: its button is not drawn, and the screen of the settings marks it.
7. Every change is logged and works from the next time the screen is opened.

## Logic without a release

It is possible for part of the logic. Proposed in this order, each with a file of its own before it is built:

| Step | What can be set | Example | Proposal |
| --- | --- | --- | --- |
| 1 | Conditions of buttons, rule 4 | "Print" only when the status is confirmed | With this file |
| 2 | Rules at saving: conditions as above, then refuse, warn or fill in a value. The backend applies them | No confirming without a tax id | Next. The same conditions |
| 3 | When something happens, do this: send a mail, call another system | Invoice confirmed: tell accounting | With the first business screen. The [outbox](../02-design/decisions/0004-outbox-and-edi-service.md) can carry it; nothing writes to it yet |
| 4 | Formulas in a small, closed language that can only calculate | Amount by weight and rate | Only when a real case needs it |
| - | Scripts or SQL typed on a screen | | **No**, see below |

Always a release: a new screen, field, table or call, and a new kind of action.

Scripts are possible technically and not proposed. They would run with the access of the application, which reaches the database of every company. No test,
review or commit hook sees them, and an update can break them unnoticed.

From step 2 on, a rule needs what code has: a draft, a trial on an existing record, versions with a way back, and the log. A rule that fails
must say which one it was.

## Permissions

System administrators only, at `/system`.

## Acceptance criteria

- **AC-1** Given a button, when its label, icon, style, group or order is changed and saved, then every company sees that the next time the screen is opened.
- **AC-2** Given a function that the page declares, when it is chosen for a new button, then pressing the button runs it.
- **AC-3** Given "open a program" with a program, when the button is pressed, then that program opens in a tab; given a user without a right to it, then the button is not drawn.
- **AC-4** Given a user without the right of a button, then it is not drawn, and the call is refused.
- **AC-5** Given a right that is less than the function needs, when it is chosen, then it is refused at the cell.
- **AC-6** Given a condition that is not met, then the button is grey with its reason, or hidden, as it is set.
- **AC-7** Given a button that is not shown, then nobody sees it; given "back to standard", then it is as the release brought it.
- **AC-8** Given a function that the running version lacks, then the button is not drawn, the page works, and the settings mark it.

## Open questions

1. **Can a company change its buttons too?** Proposed: not at first. Later in its own layer over the standard, as for the menu, and only label, order and hiding.
2. **By role: through rights, or a setting for each role and button?** Proposed: through rights. A setting for each pair grows to the number of
   buttons times that of roles, and can say something else than the right does.
3. **Which logic is needed first?** Two or three real cases decide whether step 2 or step 3 comes next, and whether step 4 is needed at all.

## When this is approved

Two approved files change with it: [Menu and programs](menu-and-programs.md#not-included) says that what a button does is always a release, and
[Options of a tenant](tenant-options.md#not-included) leaves out formulas and scripts. The second stays true for steps 1 to 3.
