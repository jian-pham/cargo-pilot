# Buttons of a program: design

- **Status:** Draft, the screen only. Tables, calls and tasks follow when the business file is approved. Of it, only the size and closing of the panel are built.
- **Business:** [Buttons of a program](../01-business/buttons.md)
- **Module:** `catalog`; `app-fe/src/system/programs`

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

`ButtonsDialog`, the window over the table, goes. With it goes entering buttons on a line that is not saved yet: AC-35 of
[Menu and programs](../01-business/menu-and-programs.md) has to change.

## Rejected alternatives

- **A window over the table**, as built. It hides the program and is too small for conditions.
- **Cells of the table.** One cell cannot hold a list whose entries have ten values each.
- **Saving with the table.** Two places would then hold unsaved values of one program.
- **A tab of its own**, as roles have. The owner wants the panel, and one button at a time fits its width.
