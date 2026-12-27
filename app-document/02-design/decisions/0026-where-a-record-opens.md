# 0026. A record is changed in its row, in a side panel, or in a tab

- **Status:** Accepted, 2026-12-24. The owner chose the rule and the way it works, after ThingsBoard. The form of the address and the
  behaviour with text that is not saved were ours, and the owner approved them on 2026-12-24.

## Context

Every record opened in a tab of its own. An office has four fields: a whole tab for them is mostly empty, and whoever looks through
several records opens and closes a tab for each.

## Decision

1. **A record opens in a side panel.** It slides in at the right edge, as high as the tab, and lies over the list, which keeps its full
   width in every window. Only the cross closes it: a click beside it does not. Asked for by the owner on 2026-12-24.
   **One exception, the programs of `/system`** (the owner, 2026-12-27): there the panel takes half of the page, and a click on the list closes it. No other screen follows.
   **A right click on a row opens its menu, and "Detail" there opens the record**, in the panel or in its tab. A double click opens no record, on any screen of both sites: the owner took it back on 2026-12-26,
   because in a table that is edited the same double click opened an editor in one cell and the panel in the next. On a heading of a tree it still opens or closes what is below.
   One click only chooses the row, because a panel at every click disturbed the owner. The menu is that of gridnova,
   with "Detail" first, and on most lists alone (the owner, 2026-12-26). What the record itself offers, such as its history, its tenants or a copy, is not repeated there. Only what can be done nowhere else stands
   below it: taking back an unsaved row, the way between a program and its place in the menu, and in the menu itself new areas and groups, moving by one place, and back to standard. Edit is not among them: it stands in the panel. Delete is, for the records of a table that can be deleted, and waits for Save ([ADR 0030](0030-a-table-is-saved-as-a-whole.md); the owner, 2026-12-26). What the user may not do, or what the
   record does not allow, is left out. There is no column for actions. The owner decided all this on 2026-12-24, and took back the button at the end of each row, which was built first.
   With the keys, Shift+F10 or the Menu key opens the menu of the chosen row. Enter opens no record either: it goes to the cell below, as in a spreadsheet. A click marks the row, in every table of both sites, and the mark follows the arrow keys. The owner asked for that on the same day.
2. **A record that is too large for it opens in a tab of its own**: many fields, or a table inside. Among the present ones only roles, for
   their table of rights; later shipments and invoices.
3. **A small window in the middle is only for a question**, or for one or two fields.
4. **The panel is for reading first.** "Edit" opens the form, and saving or Cancel leads back. A new record starts with the form.
   **Its buttons stand in the bottom right corner**, in a row that stays in sight while the rest scrolls, the main one last: Edit, Suspend or a new link while
   reading, Cancel and Save in the form. Each part has its own, so another part never shows them. Asked for by the owner on 2026-12-24.
5. **One record has several parts, each a tab in the panel**: the details, then what belongs to it, such as the users of an office, and
   the history. "Detail" starts with the details; the other parts are chosen in the panel. A part exists only when there is data for it.
6. **The address of the list names the open record**: `MDM_CMP_PTN?q=blue&open=5`, or `open=new`. A link, a reload and Back work. `_5` and
   `_new` ([ADR 0025](0025-screen-codes.md)) remain for records with a tab of their own.
7. **Text that is not saved is given up only after a question**, whichever way leads to another record: a row, the cross, Back.
   Only the form in the panel counts here. Changes that wait in the cells of the list are not touched by opening or closing a record, so they ask nothing.

8. **Nothing blocks or blurs the list behind a side panel**, on any screen. Only a question or a small window does, because it must be answered first, and only in its own tab ([popups](../frontend-structure.md#popups-stay-in-their-tab)).
   The list of actions had a sheet that did; it was changed on 2026-12-24, after the owner asked why the two differ.

## Changed on 2026-12-24: the row comes first

The owner decided that a side panel is not the first choice where the table already shows everything.

| The record | Where it is added, changed and deleted |
| --- | --- |
| The table shows every field that can be changed | **In its row**, with the editors of gridnova. No side panel |
| More fields than the table shows, or parts of its own such as a history | In the side panel (points 1, 4 to 8) |
| Many fields, or a table inside | In a tab of its own (point 2) |

Between the last two, how complex the record is decides. Each screen says in its design which one it uses.

**Changed again on 2026-12-24:** [ADR 0030](0030-a-table-is-saved-as-a-whole.md) takes the place of points 1 to 5 below. Cells are edited one by one and the table is saved as a whole.
Since 2026-12-25 no screen follows those points any more; they stay as the record of what was built first.

**State: built** for the first four screens of the table below, on both sites. The editors are those of gridnova; nothing is drawn by us in a cell.

1. **New, Edit, Save, Cancel and Delete stand only in the side panel, or above the head of the table, in the line of the search box.** Never in a cell or a column.
   The owner decided this on 2026-12-24. Edit and Delete act on the row that the user is on, and rest without one or where the record does not allow it. While a row
   is open, Cancel and Save take their place, in the same room, so the line does not move. A switch such as on or off stays in its cell, because it is the value itself.
2. "Edit" opens the editors of the whole row at once, not of a single cell: several fields then make one save with one version. A double click, Enter and F2 do the
   same, with the keyboard in the cell that was meant. While a row is open, a right click opens no menu of ours, because that of gridnova would first save the row or give it up;
   in an editor the browser shows its own, to paste.
3. Enter, Ctrl+S or Save saves, Escape or Cancel gives up. What the backend refuses is said above the table, and the row stays open with what was typed; a field that it
   names is marked. When somebody else was faster, their version can be loaded, after a question.
4. "New" adds an empty row and opens it. "Delete" asks first, as everywhere, and is offered only where the backend has a call for it.
5. One row is open at a time. Pressing another row saves the open one, as gridnova does it, or stays when something is wrong. A search, another page, opening or closing a level of a tree, or
   closing the tab asks first when something was typed (point 7).
6. "View" still opens the side panel, to read, without "Edit". Customers and administrators had a form in the
   panel until 2026-12-25, and in a tree "Edit" led to the row. The owner had both taken away: what the table shows is changed only there, so opening or closing a record never asks about unsaved text.
   Only a program that was added keeps its form, for its buttons.
   Whoever follows a link to a record that is not on the present page searches for it to change it.

| Screen | In its row | Why |
| --- | --- | --- |
| Programs (`/system`) | Built, cell by cell and saved as a whole (ADR 0030) | Name, on or off, and the code of an added one |
| Standard menu, master menu | Built, cell by cell and saved as a whole (ADR 0030) | Name, other names, the group, the icon, and shown or hidden |
| Customers (`/system`) | Built, cell by cell and saved as a whole (ADR 0030) | Code, name, contact |
| Administrators (`/system`) | Built. Since [ADR 0030](0030-a-table-is-saved-as-a-whole.md) saved as a table, with the links for the passwords above it | Sign-in name, name, active |
| Offices, partners, users | No | They have a history, and more fields than the table shows |
| Tenants, packages | No | Several parts, or a list of programs |
| Starting roles (`/system`) | No, in the side panel since 2026-12-24 | The table of rights fits there, the owner found. The roles of a tenant stay in their tab |

## How the parts of a side panel behave

As built, and confirmed by the owner on 2026-12-24.

| When | What happens |
| --- | --- |
| The panel opens | Only the details are there. Where the list came whole (programs, menu) they come from it, otherwise one call asks for the record |
| Another part is opened | Only then it calls the backend |
| The user goes to another part | The details stay in the page and are only hidden, so a half-typed form is kept. Any other part is taken away, unless it holds an open form (`keep`) |
| The user comes back to the history | It is asked for again, because nothing of it is kept: it always shows the newest |
| Another record is opened, or the panel is closed | The form of the old one is gone. If something was not saved, a question comes first |
| Another tab of the application is opened | The whole tab is only hidden, with its panel and what was typed |

## Rejected alternatives

- **Everything in tabs**, as before. It suits large records, and is too much for small ones.
- **Everything in the panel.** A table of rights or of containers has no room in 32 rem.
- **A sheet that blocks the list behind it.** The next row could not be used.
- **A card beside the list, which becomes narrower.** Built first; the owner refused it on 2026-12-24, because it looked like one more
  block of the page and squeezed the table. For some hours the list became narrower on
  a wide screen under the panel as well, to keep the button at the end of the rows in reach; the owner refused that too, on the same day.
- **A button with a menu at the end of each row**, pinned there, and at the start before that. Built first; taken back by the owner on 2026-12-24: actions belong above the
  head of the table or in the panel, not in its cells.
- **One click anywhere on the row**, and a link on its code. Built first; refused by the owner on 2026-12-24. Whoever selects cells or only looks
  at the list opened panels without wanting to.
- **A double click, or Enter, on the row.** Built first; taken back by the owner on 2026-12-26 (point 1).
- **A panel at the left.** The menu is there.
- **A click beside the panel closes it.** Considered with the owner on 2026-12-24 and left out.
- **Buttons in the head of the panel, or after the last field.** Built first. They stood in another place in every panel, and those below a long form were out of sight.
- **Save and Cancel, or Edit, at the end of the row**, as gridnova can draw them (`rowEditActions`). Built first; refused by the owner on 2026-12-24.
- **Editing at once, without a button for it.** One click less, but a record that is only looked at could be changed by mistake.

## Consequences

- Nothing on the row shows that a right click does something. A quiet line below each list says it, beside the number of records where there is one.
- An entry of the menu has no address, so a record cannot be opened in another tab of the browser from there.
- Only roles, and the own areas and groups of a menu, have a call that deletes. Partners, offices, users, tenants, customers and packages are made inactive or suspended instead, so
  their screens offer no "Delete".
- An open panel hides the right part of the list, and the buttons above it. The left part can still be used, also to open another record.
- One new record of a small kind at a time. Two at once (answered 2026-12-23) remains possible for records in tabs.
- An old address such as `MDM_CMP_PTN_5` no longer exists.
- Two ways to open a record instead of one, so every new screen says in its design which it uses.
- The same holds at `/system`, asked for by the owner on 2026-12-24. A tenant is named by its code: `tenants?open=acme`. A new tenant keeps
  a page of its own, for the many fields. The connection, a new subscription and the first administrator are forms inside the panel of the tenant, one at a time.
