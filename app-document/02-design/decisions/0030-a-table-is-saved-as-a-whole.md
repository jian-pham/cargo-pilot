# 0030. A table is edited cell by cell and saved as a whole

- **Status:** Accepted, 2026-12-24. The owner asked for it, approved the rule and the way it works, and chose one screen to begin with. On the same day the owner
  replaced the editors of a whole row, built first, by those of single cells, as the rule for every table that is edited.
- Takes the place of points 1 to 5 of "the row comes first" in [ADR 0026](0026-where-a-record-opens.md): there, a whole row opened, and leaving it saved it.

## Context

Records are changed in their row, but each row was a call of its own, sent as soon as the user went to another one. Twenty rows were twenty calls. Nobody could look over their
changes or take them back, and rows that belong together, such as the lines of an invoice, were for a moment saved only in part.

## Decision

Which way a screen takes depends on the record:

| The record | How it is saved |
| --- | --- |
| The table shows every field that can be changed, and lines inside a document such as freight or containers | **The whole table at once**, `useTableEditing`. The default for a new screen of this kind |
| More fields than the table, or parts of its own such as a history | One record, in its panel or tab (ADR 0026) |
| An action of the business: suspend, activate, send a link, issue an invoice | Always alone, with a call of its own. It has its own right, conditions and consequences, so it is never part of "Save" |

Two cases inside such a table, decided by the owner on 2026-12-25:

- **A switch such as "on" or "shown" is a value of the row**, so it waits for Save like any other cell. Where it counts for more than its row, Save asks once for the whole table: turning programs
  off takes them away in every company, so their names stand in the question.
- **The order is saved at once**, by dragging or "Move up" and "Move down", because the tree itself shows the result. It rests while something waits, and so does "Back to standard":
  they would act on what is not saved yet, or make it out of date.

In the table:

1. **Cells are edited one by one, as in a spreadsheet.** Typing on a cell, a double click, Enter or F2 opens the editor of that cell alone; Tab goes to the next one, Enter to the one below, Escape gives up the cell.
   Paste from a spreadsheet, the fill handle, Delete, Ctrl+Z and Ctrl+Y are those of gridnova. The programs have no fill handle (the owner, 2026-12-26). On a cell that cannot be edited, a double click does nothing and Enter goes to the one below: the record is opened from the menu of a right click ([ADR 0026](0026-where-a-record-opens.md)).
2. **Nothing is sent before Save.** A changed row and its changed cells are marked. "New" puts an empty row on top and chooses its first cell; typing opens it. "Save (n)" and Ctrl+S send every change in one call, with what stands in the open cell.
   "Discard all" asks first; the menu of a row takes back that row alone. There is no "Edit" button, because every cell is ready to be edited.
3. **Everything is saved, or nothing**, in one transaction. Half a table would leave the user guessing which rows went in.
   Save asks first (the owner, 2026-12-26), once for the whole table and after the rules of the columns ([the question](../frontend.md#the-question-before-saving)).
4. **A wrong value stays in its cell and is marked**, so nobody is held in a cell. Save checks the rules of the columns first and sends nothing while one is broken. A refusal of the backend names **every** row
   that is wrong, with its field. Nothing that was typed is lost.
   Each wrong cell is marked and says its reason itself, so it is not said again above the table (the owner, 2026-12-25). Only what no cell shows is listed there: a whole row, or a hidden column.
   The keyboard goes to the first wrong cell, with the reason in a tooltip. Once that is corrected with Enter or Tab it goes to the next one, until none is left. What concerns a whole row is said at its first cell.
   The table shakes for a moment when a save is refused or fails (the owner, 2026-12-25). gridnova does it (`shakeOnRefusal`), also for a value that a cell does not take. With reduced motion its border turns red instead.
5. Each changed row carries its `version`. When somebody else was faster, the user can load their version of those rows; the other changes stay.
6. Another search or page keeps the changes. Rows that the page does not show stand on top, so nothing unsaved is out of sight. Closing the tab asks first. A reload loses them.
   In a tree they stay where they are, with the levels above them, also when a level is closed or a search leaves them out. A new row stands at its place in the tree.
7. **Adding rows moves nothing but the rows** (the owner, 2026-12-25). The table is 15 rows high with none, few or many, and scrolls beyond that. When the scrollbar comes, it takes its room from the columns, as in
   AG Grid. Rejected the same day after a trial: always keeping that room, which looked like an empty column. "Save" has room for its number. That everything was saved is said in a toast, not above the table.

The call is `POST /{records}/changes` with `{added: [...], changed: [...]}`, and `deleted: [{id, version}]` where records can be deleted. At most 200 rows of each. It answers the saved records. The fields
of a refusal are named `added[0].code` and `changed[3].name`; `changed[3].version` with `staleVersion` stands for the whole row. The body is the usual `ApiError`.

## State

**Built:** the shared part (`tableEditing.ts`, `useTableCells.ts`, `TableButtons.tsx`), the customers, packages, administrators and programs of `/system`, and the menu on both sites. An administrator who is added gets a link that is shown once: the answer has one for each, and they stand above the table until each is closed.

The menu sends its new areas and groups as `added`. So do the programs (the owner, 2026-12-27): a new one stands right below the chosen line. The buttons of an added one open in a window from their cell, and what is entered there waits in the table like the rest.

**Deleting is a part of Save** (the owner, 2026-12-26). "Delete" in the menu of a row, or above the table, marks the row in red and struck through; its menu then takes that back. Save names what is
deleted for good in its question, with a red button. The backend deletes after it has added and changed, so a group can be emptied and deleted in one save, and an area with its groups. Built for the own
areas and groups of the menu, on both sites, and for added programs. Customers have no "Delete", because they are suspended instead (the owner, 2026-12-26). Packages and administrators have none either: no rule says when they may be deleted. It took the place of a call of its own, sent at once.

**Not built:** a new group cannot go into a new area before that area is saved.
Pasting changes the rows that are there; it adds none.

## Rejected alternatives

- **Editors in the whole row.** Built first; the owner chose single cells on 2026-12-24. In a row nothing could be pasted or filled over several rows, and each row had to be opened and closed.
- **A call for each cell.** As many calls as cells, and rows that are half changed for everybody else.
- **Saving each row when it is left**, as before. Simple, and at most one row is lost, but slow for many rows and impossible to look over.
- **Saving what is right and answering what is not.** The user would have to work out which half went in, and rows that belong together would no longer agree.
- **The browser sends one call for each row when Save is pressed.** The same half-saved table, and as many calls.
- **Asking to save or discard before a search or another page.** Discussed first; keeping the changes in sight is less in the way and loses nothing.
- **One save for everything, also for large records and actions.** A right or a condition of one action would stop the whole table.
- **Opening the first cell of a new row at once.** Built first; the owner found it in the way. In AG Grid and RevoGrid too, opening an editor is a call of its own; their documents name none that comes with adding a row.
- **A table as high as its rows**, as lists to read are. Each new row pushed down what is below it.

## Consequences

- A table that is edited is empty below its last row when it has few.
- One row that somebody else changed stops the whole save, until the user takes their version or removes the row.
- Changes are only in the memory of the page. A crash or a reload loses all of them, not one row.
- Undo reaches back only to the last time that rows came or went, such as after "New", a save or another page, because the grid then gets other rows.
- Each such list needs a second way to write in the backend, with checks that name rows.
