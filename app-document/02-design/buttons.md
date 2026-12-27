# Buttons of a program: design

- **Status:** Approved (2026-12-27, by the owner) for the screen, and built. The parts below the screen were written while building it.
- **Business:** [Buttons of a program](../01-business/buttons.md)
- **Module:** `catalog` and `platform`; `app-fe/src/system/programs` and `app-fe/src/common/buttons`
- **Decision:** [ADR 0034](decisions/0034-buttons-are-data.md)

## Screen

The owner decided on 2026-12-27 that buttons are set in the side panel, because a button has too many values for a cell. The panel of a program gets
the tabs "Details" and "Buttons". "Details" is only read, as today.

```text
MDM_CMP_PTN  Partners                    x     MDM_CMP_PTN  Partners                    x
Details | Buttons                              Details | Buttons
------------------------------------------     ------------------------------------------
ABOVE THE LIST                                 < All buttons          Print (print)
 :: Export         partner.export    on         Function   [ partner.print         v ]
 :: Group "Print"                               Label      [ Print ]  Other languages ...
    :: Print       partner.print     on         Icon [ printer v ]    Style [ Normal v ]
    :: Labels      partner.labels    off        Place [ Side panel v ] Group [ Print v ]
SIDE PANEL                                      Shown      [x]
 :: Offices        open ADM_ORG_OFC  on         Enabled when ALL are true
MENU OF A ROW                                     [ active v ] [ is v ] [ yes v ]     x
 (none)                                           + Condition
                                                Otherwise  (o) grey, reason [ ... ]  ( ) hidden
                                               ------------------------------------------
                          New  Discard  Save                       Discard  Save
```

| Subject | Design |
| --- | --- |
| Panel | Half of the page. A click on the list closes it, after a question when something is not saved. Only on this screen ([ADR 0026](decisions/0026-where-a-record-opens.md)). Built |
| List | By place, then group, in the order in which users see them. Dragging changes order, group and place, as far as the function allows |
| One button | A click opens its values in the same panel, with a way back to the list. Going back loses nothing |
| Function | A select with what the page declares. "Open a program" adds a select of programs |
| Conditions | One line each: field, comparison, value. The value is a select when the field has a fixed list |
| Save | One for all buttons of the program, apart from the Save of the table. It asks first, as every save. Leaving with changes asks too |
| Marks | "Changed", with "Back to standard"; and "Not in this version" for a function that is missing |
| Cell "Buttons" in the table | Only read: their names. A double click or Enter opens the panel at this tab |
| New program | Saved first, then its buttons are entered |
| Roles | Not here. The table of rights has a box for each button, as today |

The window over the table is gone, and with it entering buttons on a line that is not saved yet. While the table holds changes of a program, its buttons
cannot be saved: both would write the same version. Below the buttons stand the plain rights of the screen, such as opening it; those of an added program are entered there.
Besides dragging, two arrows move each button and group, for the keyboard.

## Tables

| Column | Holds |
| --- | --- |
| `catalog.program.buttons` | `jsonb`, null while all is as the release brings it: `{groups, buttons}`. Of a button that the page brings, only the fields that differ |

There is no table for buttons. They have the version and the log of their program, and are always read and written together.

## What a page declares

`page-buttons/<module>.yml` of the backend, by the code of the program: the `places` where the page draws buttons, the `fields` for conditions, the `functions` with the rights that
their calls need, and the `buttons` it brings. The frontend has the code of each function under the same name, given to `PageButtons` or `useRowButtons` by the page.
`scripts/spec-check.mjs` compares both. A button that a page brings is also a control of the program, in both databases, so roles know it without the catalog.

## How a role comes in

- A button is given as `{thing}:{id}`, such as `user:password-link`, in the same table as every right. `thing` is the word that the codes of the program begin with.
- `RightsService` takes away what is not shown, for `ADMIN` too, then adds the rights that the functions of the buttons need. So the access rules go on checking plain rights.
- `GET /api/context` uses what the roles say themselves, before those rights are added: otherwise one button would show another that needs the same right. This costs one query more.
- "Open a program" is left out for whoever may not open that program. It needs no right of a call.
- A function whose rights begin with the word of another program cannot be chosen: a role could otherwise get rights of a program that the company has not bought.

## Calls

| Call | |
| --- | --- |
| `GET /api/system/programs/{code}/buttons` | What is set, and what the page offers. Each of `buttons` is `{code, missing, values, standard}`; `standard` is null for one that was added |
| `PUT`, the same | `{version, controls, groups, buttons}`, all buttons in their order. What is wrong is said at its field, such as `buttons[2].target` |
| `GET /api/context` | Each screen has `buttons`: those of this user, in their language, with their conditions. The frontend draws them and decides nothing else |

A condition decides only how a button looks. Whatever must not happen is refused by the call itself.

## Rejected alternatives

- **A window over the table**, as built. It hides the program and is too small for conditions.
- **Cells of the table.** One cell cannot hold a list whose entries have ten values each.
- **Saving with the table.** Two places would then hold unsaved values of one program.
- **A tab of its own**, as roles have. The owner wants the panel, and one button at a time fits its width.
