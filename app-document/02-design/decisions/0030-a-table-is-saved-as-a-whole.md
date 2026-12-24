# 0030. A table that is edited is saved as a whole

- **Status:** Accepted, 2026-12-24. The owner asked for it, approved the rule and the way it works, and chose one screen to begin with.
- Changes point 5 of "the row comes first" in [ADR 0026](0026-where-a-record-opens.md): there, leaving a row saved it.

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

In the table:

1. A row is opened and edited as before. Leaving it, with Enter or by pressing another row, **keeps the change in the table** and sends nothing. The row is marked as added or changed.
2. **"Save (n)" sends every change in one call.** While a row is open, Save and Ctrl+S take that row along. "Discard all" asks first; the menu of a row takes back that row alone. Escape and Cancel give up only the open row.
3. **Everything is saved, or nothing**, in one transaction. Half a table would leave the user guessing which rows went in.
4. A refusal names **every** row that is wrong, with its field. Above the table stands a list of them, and the cells are marked. Nothing that was typed is lost.
5. Each changed row carries its `version`. When somebody else was faster, the user can load their version of those rows; the other changes stay.
6. Another search or page keeps the changes. Rows that the page does not show stand on top, so nothing unsaved is out of sight. Closing the tab asks first. A reload loses them.

The call is `POST /{records}/changes` with `{added: [...], changed: [...]}`, and `deleted: [{id, version}]` where records can be deleted. At most 200 rows of each. It answers the saved records. The fields
of a refusal are named `added[0].code` and `changed[3].name`; `changed[3].version` with `staleVersion` stands for the whole row. The body is the usual `ApiError`.

## State

**Built:** the shared part (`tableEditing.ts`) and the customers of `/system`, the first screen.

**Not built:** programs, the two menus and administrators still save row by row. Deleting in the table: customers have no call that deletes. Pasting several rows from a spreadsheet.

## Rejected alternatives

- **Saving each row when it is left**, as before. Simple, and at most one row is lost, but slow for many rows and impossible to look over. It remains only on the screens above until they are changed.
- **Saving what is right and answering what is not.** The user would have to work out which half went in, and rows that belong together would no longer agree.
- **The browser sends one call for each row when Save is pressed.** The same half-saved table, and as many calls.
- **Asking to save or discard before a search or another page.** Discussed first; keeping the changes in sight is less in the way and loses nothing.
- **One save for everything, also for large records and actions.** A right or a condition of one action would stop the whole table.

## Consequences

- One row that somebody else changed stops the whole save, until the user takes their version or removes the row.
- Changes are only in the memory of the page. A crash or a reload loses all of them, not one row.
- Each such list needs a second way to write in the backend, with checks that name rows.
