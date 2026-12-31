# Buttons of a program

- **Status:** Approved (2026-12-27, by the owner), and built. What differs from the approved text is in [As built](#as-built).

## Goal

The system administrator sets the buttons of a screen without a developer: what each one calls, how it looks, who has it and when it can be
pressed. Each role then gets the screens and the buttons that it may use.
Logic is a file of its own: [Logic without a release](logic-without-release.md).

## What there was before

The "buttons" on the screen Programs were only **rights**, such as `partner:write`. One right stands for several buttons (New, Edit and Save), and still does.
Label, icon, place, function and condition of every button were in the source of its page.

## Not included

- Writing a new function on a screen. The source declares functions; the screen chooses from them.
- How New, Save, Discard, Cancel and Delete of a table or form look: the same on every screen. A role still gets or lacks them, as "Edit" of that screen.
- Settings of a single user.

## Two places

| Place | Says |
| --- | --- |
| **Programs** | The whole: which buttons a screen has at all, what each calls and how it looks |
| **Rights of a role** | For each role: which screens it opens, and which of their buttons it has |

A role can only be given what Programs has. The same table serves the starting roles at `/system` and the roles of a company.

## Data

| Field of a button | Rule |
| --- | --- |
| Id | Unique in its program, such as `password-link`. Fixed once saved |
| Function | One that the page declares, or a general one: "open a program", with the program to open. Never a name or address typed freely |
| Label, other languages, icon | Icon from the fixed list. The label is needed, unless there is an icon and a description |
| Style | Main, normal or dangerous. At most one main button in a place |
| Place | Above the list, in the side panel, or in the menu of a row. The function says which are possible |
| Group and order | Buttons of one group stand together, or open from one button as a menu |
| Shown | Off removes it for everybody |
| Enabled when | Conditions, see rule 4 |
| Otherwise | Grey with a reason, or hidden |

## States and rules

1. A role gets **buttons**, one by one. A user sees those that any of their roles has. Any button of a screen brings opening it along, as today.
2. The page declares with each function which rights its calls need. Whoever has the button has these rights: they follow from the button and are not set beside it. The
   backend goes on checking the right of each call ([ADR 0010](../02-design/decisions/0010-access-rules.md)).
3. Two buttons whose functions need the same right are shown apart, but their calls are not refused apart. Where that matters, a release gives each call a right of its own.
   The table of rights marks such buttons.
4. A condition is a field that the page declares, a comparison (is, is not, is one of, is empty, is not empty) and a value. All must be true. What the function itself refuses,
   such as a link for an inactive user, stays refused.
5. A page brings its buttons with it. A setting holds only what differs, and "back to standard" removes it.
6. A function that the running version does not have: its button is not drawn, and the screen of the settings marks it.
7. Every change is logged and works from the next time the screen is opened.
8. A new button belongs to no role until it is ticked. `ADMIN` has all. One that is taken off in Programs is gone from every role.

## Permissions

The buttons of a screen: system administrators only, at `/system`. The buttons of a role: as today, the system administrator for the starting roles and the
administrator of a company for its own.

## Acceptance criteria

- **AC-1** Given a button, when its label, icon, style, group or order is changed and saved, then every company sees that the next time the screen is opened.
- **AC-2** Given a function that the page declares, when it is chosen for a new button, then pressing the button runs it; given a name that is not declared, then it is refused.
- **AC-3** Given "open a program" with a program, when the button is pressed, then that program opens in a tab; given a user without a right to it, then the button is not drawn.
- **AC-4** Given two roles with different buttons of one screen, then each user sees those of their own role only; given a user without any button that needs a right, then the call is refused.
- **AC-5** Given a button that Programs does not have, when a role is given it, then it is refused; given one that is taken off in Programs, then no role has it.
- **AC-6** Given a condition that is not met, then the button is grey with its reason, or hidden, as it is set.
- **AC-7** Given a button that is not shown, then nobody sees it; given "back to standard", then it is as the release brought it.
- **AC-8** Given a function that the running version lacks, then the button is not drawn, the page works, and the settings mark it.

## Answered by the owner on 2026-12-27

1. A button calls a declared function only. Nothing is typed freely.
2. A company does not change the buttons of a screen, at first.
3. Programs says which buttons a screen has. The rights of a role say which screens and which buttons that role has.
4. The buttons are set in the side panel of the program, not in the table: [design](../02-design/buttons.md).

## As built

- A button always needs a label. The approved text let an icon with a description do instead.
- In the menu of a row the buttons of a group stand one after the other: that menu has no menu inside it.
- The functions that pages declare so far are "New password link" of Users, and "Confirm", "Issue" and "Cancel" on the two forms of the
  [option demo](../02-design/option-effects.md#actions-of-the-demo). "Open a program" works on Users, Offices, Partners and Locations. Every other
  function comes with a release, and is then chosen here.
- The screens Roles, Options and Menu have no place for buttons yet, and `/system` has none: its pages are no programs.

## What it changed elsewhere

[Menu and programs](menu-and-programs.md#not-included) said that what a button does is always a release, and that the buttons of a program of the product are fixed.
Both changed, and so did its AC-35: rights and buttons are entered after a new program is saved. So did [Roles and permissions](roles-and-permissions.md), where a control is a right and a button at once.
