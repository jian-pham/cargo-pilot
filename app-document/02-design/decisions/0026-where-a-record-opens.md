# 0026. A record opens in a side panel over its list, a large one in a tab

- **Status:** Accepted, 2026-12-24. The owner chose the rule and the way it works, after ThingsBoard. The form of the address and the
  behaviour with text that is not saved are ours.

## Context

Every record opened in a tab of its own. An office has four fields: a whole tab for them is mostly empty, and whoever looks through
several records opens and closes a tab for each.

## Decision

1. **A record opens in a side panel.** It slides in at the right edge, as high as the tab, and lies over the list. From 1280 px of width
   the list makes room for it, so that the button at the end of each row stays in reach.
   **A click on a row opens nothing.** Each row ends with a button for its actions, which is pinned at the right edge of the table: view, edit, history, then what the screen adds, and
   delete last, after a question. What the user may not do, or what the record does not allow, is left out. The
   button fills its cell, so a click anywhere in the cell opens the menu, also where it has one entry. The owner asked for this on 2026-12-24, because a panel at every click disturbed them.
   The click still marks the row, in every table of both sites, and the mark follows the arrow keys. The owner asked for that on the same day.
2. **A record that is too large for it opens in a tab of its own**: many fields, or a table inside. Among the present ones only roles, for
   their table of rights; later shipments and invoices.
3. **A small window in the middle is only for a question**, or for one or two fields.
4. **The panel is for reading first.** A pencil opens the form, and saving or Cancel leads back. A new record starts with the form.
5. **One record has several parts, each a tab in the panel**: the details, then what belongs to it, such as the users of an office, and
   the history. "View" starts with the details, "History" with the history. A part exists only when there is data for it.
6. **The address of the list names the open record**: `MDM_CMP_PTN?q=blue&open=5`, or `open=new`. A link, a reload and Back work. `_5` and
   `_new` ([ADR 0025](0025-screen-codes.md)) remain for records with a tab of their own.
7. **Text that is not saved is given up only after a question**, whichever way leads to another record: a row, the cross, Back.

8. **Nothing blocks or blurs the list behind a side panel**, on any screen. Only a question or a small window does, because it must be answered first.
   The list of actions had a sheet that did; it was changed on 2026-12-24, after the owner asked why the two differ.

## Rejected alternatives

- **Everything in tabs**, as before. It suits large records, and is too much for small ones.
- **Everything in the panel.** A table of rights or of containers has no room in 32 rem.
- **A sheet that blocks the list behind it.** The next row could not be used.
- **A card beside the list, which becomes narrower.** Built first; the owner refused it on 2026-12-24, because it looked like one more
  block of the page and squeezed the table. The panel still lies over the page; since the button moved to the end of the row, the list does become narrower on a wide screen.
- **A click anywhere on the row**, and a link on its code. Built first; refused by the owner on 2026-12-24. Whoever selects cells or only looks
  at the list opened panels without wanting to.
- **A panel at the left.** The menu is there.
- **Editing at once, without a pencil.** One click less, but a record that is only looked at could be changed by mistake.

## Consequences

- The button stood at the start of the row first. The owner asked for the end, pinned, on 2026-12-24.
- Only roles, and the own areas and groups of a menu, have a call that deletes. Partners, offices, users, tenants, customers and packages are made inactive or suspended instead, so
  their rows offer no "Delete".
- On a window narrower than 1280 px an open panel hides the right part of the list, with the buttons. It has to be closed to use another row.
- One new record of a small kind at a time. Two at once (answered 2026-12-23) remains possible for records in tabs.
- An old address such as `MDM_CMP_PTN_5` no longer exists.
- Two ways to open a record instead of one, so every new screen says in its design which it uses.
- The same holds at `/system`, asked for by the owner on 2026-12-24. A tenant is named by its code: `tenants?open=acme`. A new tenant keeps
  a page of its own, for the many fields. The connection, a new subscription and the first administrator are forms inside the panel of the tenant, one at a time.
