# 0026. A record opens in a panel beside its list, a large one in a tab

- **Status:** Accepted, 2026-12-24. The owner chose the rule and the way it works, after ThingsBoard. The form of the address and the
  behaviour with text that is not saved are ours.

## Context

Every record opened in a tab of its own. An office has four fields: a whole tab for them is mostly empty, and whoever looks through
several records opens and closes a tab for each.

## Decision

1. **A record opens in a panel at the right of its list.** The list stays usable: a click on another row shows that one.
2. **A record that is too large for it opens in a tab of its own**: many fields, or a table inside. Among the present ones only roles, for
   their table of rights; later shipments and invoices.
3. **A small window in the middle is only for a question**, or for one or two fields.
4. **The panel is for reading first.** A pencil opens the form, and saving or Cancel leads back. A new record starts with the form.
5. **One record has several parts, each a tab in the panel**: the details, then what belongs to it, such as the users of an office, and
   the history. The chosen part stays when another row is clicked. A part exists only when there is data for it.
6. **The address of the list names the open record**: `MDM_CMP_PTN?q=blue&open=5`, or `open=new`. A link, a reload and Back work. `_5` and
   `_new` ([ADR 0025](0025-screen-codes.md)) remain for records with a tab of their own.
7. **Text that is not saved is given up only after a question**, whichever way leads to another record: a row, the cross, Back.

## Rejected alternatives

- **Everything in tabs**, as before. It suits large records, and is too much for small ones.
- **Everything in the panel.** A table of rights or of containers has no room in 28 rem.
- **A panel that covers the list**, as the sheet does. The next row could not be clicked.
- **A panel at the left.** The menu is there.
- **Editing at once, without a pencil.** One click less, but a record that is only looked at could be changed by mistake.

## Consequences

- One new record of a small kind at a time. Two at once (answered 2026-12-23) remains possible for records in tabs.
- An old address such as `MDM_CMP_PTN_5` no longer exists.
- Two ways to open a record instead of one, so every new screen says in its design which it uses.
- The pages at `/system` still open their records on a page of their own. Not decided.
