# Choice lists: design

- **Status:** Draft (2026-12-28), not reviewed by the owner yet
- **Business:** [Choice lists](../01-business/code-lists.md), approved
- **Module:** `platform` and `src/modules/platform/choice-lists` own the lists; `common/choices` connects them to other modules; `master` is the first to use one

Nothing of this is built.

## The idea in one picture

```mermaid
flowchart LR
    file["choice-lists/master.yml<br/>which lists, which fields"] --> platform["platform<br/>table choice, screen, calls"]
    migration["migration of platform<br/>the choices of the product"] --> platform
    platform -- "names, with the settings of the screen" --> form["Form and list of partners"]
    saves["Saves"] -- "may the record get this code?" --> platform
    platform -- "is this code used?" --> master["master"]
```

## Who owns it

**`platform`**, as it owns the options. A list belongs to the administration of a company, and later modules need lists too. If `master` owned it, each of them would depend on `master`.

`master` depends only on `common` today, and that stays. Two interfaces in `common/choices` connect them, as `CompanySettings` does for options. They hold no business rule:

```java
/** Answered by platform, asked by Saves. */
public interface Choices {
    /** The fields of this program that take a choice, each with the code of its list. */
    Map<String, String> fieldsOf(String program);
    /** Whether a record may get this choice now. It cannot be deleted until the transaction ends. */
    boolean offers(String list, String code);
}

/** Answered by each module that stores choices, asked by platform before one is deleted. */
public interface ChoiceUse {
    String list();
    /** Those of the codes that a record has. */
    Set<String> used(Collection<String> codes);
}
```

## How the product declares a list

One file for each module, beside its settings: `app-be/modules/master/src/main/resources/choice-lists/master.yml`.

```yaml
# kind: open, a company adds its own choices, or fixed. fields: which use the list, by the code of the program.
lists:
  partner-group: { kind: open, fields: { MDM_CMP_PTN: [partnerGroup] } }
```

- `platform.config.ChoiceListDeclarations` is a plain record that reads all files, as `SettingDeclarations` does. The start stops for an unknown kind, a list without a field, or a field with two lists.
- `ChoiceListServiceImpl` takes all `ChoiceUse` and stops the start for an open list without one. The declarations know none: `Saves` reaches them through `Choices`, so a use that needs `Saves` would close a circle of beans.
- The name of a list stands in `messages/{language}/master.properties`, as `choice-list.partner-group`.
- A screen with such a field needs a place in `settings/<module>.yml`, because the choices come with its settings. A test checks this, and that `RecordFields` of the program has the field, for the files of `modules/*/src/main/resources`.

**The choices themselves stand in a migration of `platform`,** not in the file, so they are written once. As with the locations, every database gets them, new and existing (rules 1 and 7). A later release adds a migration:

```sql
INSERT INTO choice (list_code, code, name, names, sort_order, product, created_by, created_at, updated_by, updated_at)
VALUES ('partner-group', 'NEWONE', 'New one', '{"vi": "Nhóm mới"}', 60, true, 'system', now(), 'system', now())
ON CONFLICT (list_code, code) DO UPDATE SET product = true;
```

Whatever the company renamed, ordered or hid stays (AC-10). When it had added the same code itself, its row becomes one of the product and keeps its name. A release never deletes a choice.

## Tables

`platform.choice`, in the database of each company, with the columns of `BaseEntity` and:

| Column | Type | Rule it protects |
| --- | --- | --- |
| `list_code` | `varchar(50)`, not null | Unique together with `code` |
| `code` | `varchar(20)`, not null | A check: `^[A-Z0-9-]+$`. No call changes it (rule 2) |
| `name` | `varchar(100)`, not null | |
| `names` | `jsonb`, not null, `{}` | By language ([ADR 0028](decisions/0028-names-by-language.md)), rule 3 |
| `sort_order` | `int`, not null | A check: not below zero. Equal ones stand by code |
| `active` | `boolean`, not null, true | Rule 4 |
| `product` | `boolean`, not null, false | Rule 5: such a row is never deleted |
| `remark` | `varchar(200)` | For people only. No code reads it |

There is no table of lists: they are in the source. A partner gets `partner_group varchar(20)`, empty for those that exist. It holds the code and no foreign key, because the two tables are in different schemas.

| Migration | Holds |
| --- | --- |
| `platform/V25__choice_lists.sql` | The table and the changes of the menu below |
| `platform/V26__choices_of_partner_group.sql` | The choices that "Partner group" starts with. **Written only when the open question is answered**: an applied migration is never edited, and a choice of the product is never deleted |
| `catalog/V27__screen_of_choice_lists.sql` | The program, its buttons, its place in the standard menu |
| `master/V3__group_of_partners.sql` | `trade_partner.partner_group` |

These numbers are free today. When other work takes one first, the later one moves on.

## Saving a record with a choice

`Saves` checks it, so no module can forget it. After the source, the rules and the required fields, for each field of `choices.fieldsOf(program)`:

| The code in the record | Answer |
| --- | --- |
| Empty | Fine, unless the company requires the field |
| The same as before | Fine, also when it is inactive by now (rule 8, AC-5). Nothing is asked of the database |
| New or changed, and an active choice of the list | Fine |
| Anything else | 400 `validation` at the field, with `invalid` (AC-7) |

- `master` adds `partnerGroup` to its request (`@Size(max = 20)`), response, entity and `RecordFields`, and a small component `PartnerGroupUse` in `service.impl`, with only `TradePartnerRepository`, that implements `ChoiceUse`.
- `offers` reads the row `for share`. Deleting takes the rows of the list `for update` and asks for uses after that. So a choice cannot disappear while a partner is being saved with it.
- What implements `Choices` is a component of its own, with only the declarations and the repository: the service of the screen uses `Saves`, and `Saves` uses `Choices`.

## Saving a list

`Saves` has no frame for whole tables and for deleting yet ([ADR 0035](decisions/0035-one-way-to-save.md)), and a refusal inside it names `code`, not `added[0].code`, so the table could not find the cell.
`ChoiceListServiceImpl` therefore does this, in one transaction:

1. Lock the rows of the list, then **read the list again**. Only the second query sees what another administrator added while this one waited.
2. Check every row against that, and answer all that is wrong, with the row in the name.
3. Added and changed rows: `saves.create` and `saves.change` with `ChoiceSave`, which has no checks and no `RecordFields`. Deleted ones: `repository.delete`.

A list without any row has nothing to lock. When two administrators add the same first code at once, the unique key refuses the second with the general 409 `conflict`.

| Wrong | At | Code of the field |
| --- | --- | --- |
| A code that the list has already, also one deleted in the same save | `added[0].code` | `inUse` |
| A choice added to a fixed list (rule 6) | `added[0].code` | `listFixed`: "This list takes no new choices." |
| The last active choice of a fixed list made inactive | `changed[0].active`, each row that does it | `lastChoice`: "One choice must stay active." |
| A used one deleted (rule 5) | `deleted[0].code` | `choiceInUse`: "A record has this choice. Make it inactive instead." |
| One of the product deleted, or an id that is not in this list | `deleted[0].code`, `changed[0].id` | `invalid` |
| A language that is not supported | `added[0].names` | `SupportedLanguage` |
| Somebody else was faster | `changed[0].version` | `staleVersion`, 409 |

The three new texts are `field.*` in `messages/{language}/platform.properties`, and their codes are constants. No new `PlatformError` is needed. After the end of a subscription, saving is refused by
`packages.requireSaving`, as for options.

## Calls

All belong to the program `ADM_SYS_MCD`. Each gets a line in `access-rules/platform.yml` and a row in [api.md](api.md).

| Method | Path | Access | Answer | Refusals |
| --- | --- | --- | --- | --- |
| GET | `/api/choice-lists` | `choice-list:read` | 200, all lists that are shown, by name | |
| GET | `/api/choice-lists/{list}/choices` | `choice-list:read` | 200, all choices in their order, not paged | 404 `notFound` |
| POST | `/api/choice-lists/{list}/changes` | `choice-list:write` | 200, the saved choices, the added ones first | 404 `notFound`, 400 `validation`, 409 `staleVersion` |

A list is shown when the company can use at least one of its programs (`PackageCheck.shows`, rule 9). One that is not shown answers 404.

```json
// GET /api/choice-lists. The names are in the reader's language, those of screens as in the company's menu.
{ "data": [{ "code": "partner-group", "name": "Partner group", "kind": "OPEN", "screens": ["Partners"] }], "meta": null }

// GET /api/choice-lists/partner-group/choices
{ "data": [{ "id": 1, "code": "AGENT", "name": "Overseas agent", "names": { "vi": "Đại lý nước ngoài" }, "sortOrder": 10,
             "active": true, "product": true, "remark": null, "version": 0 }], "meta": null }

// POST /api/choice-lists/partner-group/changes. At most 200 rows in each of the three.
{ "added":   [{ "code": "VIP", "name": "Key customer", "names": { "vi": "Khách hàng lớn" }, "sortOrder": 60, "active": true, "remark": null }],
  "changed": [{ "id": 1, "name": "Agent", "names": { "vi": "Đại lý" }, "sortOrder": 10, "active": true, "remark": null, "version": 0 }],
  "deleted": [{ "id": 9, "version": 2 }] }

// A refusal
{ "status": 400, "code": "validation", "message": "...", "detail": "...",
  "fields": [{ "name": "deleted[0].code", "code": "choiceInUse", "message": "A record has this choice. Make it inactive instead." }] }
```

### What a form and a list of records get

No new call: `GET /api/settings/{place}` gets one more part. It is asked once for each screen and again for each form that opens, and only whoever may open the screen gets an answer. So no form needs `choice-list:read`, and rule 10 holds.

```json
{ "place": "MDM_CMP_PTN", "values": {}, "popups": {}, "columns": [], "ownColumns": false, "columnsLocked": false,
  "choices": { "partnerGroup": [{ "code": "AGENT", "name": "Overseas agent", "active": true }, { "code": "OLD", "name": "Old group", "active": false }] } }
```

In their order, with the name for the reader, inactive ones too, because records may have them. `choices` is `{}` for a screen without such a field.

### Partners

- `Partner` gets `partnerGroup`, a code or null, in the answers and in the bodies of `POST` and `PUT`. As with the other fields, a `PUT` without it empties it.
- `GET /api/partners?partnerGroup=AGENT` shows only that group, together with `q` and paging. Without it, or empty: all. An unknown code finds nothing, one longer than 20 is 400 `validation`.
  It is a `PartnerFilter` beside `PageQuery`, as `LocationFilter`. In the query the search stays in brackets: `(code or name) and (:group = '' or p.partnerGroup = :group)`.
- `PartnerRef` stays as it is: no other module needs the group.

## Program, menu and rights

| Subject | Change |
| --- | --- |
| `ADM_SYS_MCD` in `platform.program` | Named "Choice lists", `{"vi": "Danh sách lựa chọn"}`, with the permission `choice-list:read` |
| `ADM_SYS_SCD` in `platform.program` | Deleted. It was never built, so no button or right points to it. A setting of a menu for it no longer counts: `MenuTree` leaves out what is gone |
| `platform.program_control` | `choice-list:read` "See choice lists" / "Xem danh sách lựa chọn", 10; `choice-list:write` "Change choice lists" / "Sửa danh sách lựa chọn", 20 |
| `catalog.program` and its `program_control` | The same names and buttons, `url` `choice-lists`, `sold` false, as for "Options" |
| `catalog.menu_setting` | `PROGRAM`, `ADM_SYS_MCD`, `hidden` false, unless the system administrator has set that already |

- **Packages:** nothing. A program that is not sold is in every company, and rule 9 is about the lists in it.
- **Roles:** nothing. `ADMIN` has every button at once, in existing companies too. No starting role gets one.
- **When the system administrator added `ADM_SYS_MCD` before,** the trigger `take_over_program` turns it into that of the release. An added `ADM_SYS_SCD` stays theirs.

## Screens

### Choice lists, `ADM_SYS_MCD`

```text
+------------------+-----------------------------------------------------------------------+
| Partner group    | Partner group                    [New] [Delete] [Discard all] [Save]  |
|  open            | Used on: Partners                                                     |
|                  | Code    Name            Other names        Order  Active  Remark  From |
|                  | AGENT   Overseas agent  vi: Đại lý nước..  10     (on)            Product |
|                  | VIP     Key customer    vi: Khách hàng..   60     (on)            Own  |
+------------------+-----------------------------------------------------------------------+
```

| Part | Design |
| --- | --- |
| Lists, left | A column of buttons with name and kind; above the table on a narrow screen. The first is chosen. While something waits for Save the others are disabled, with the reason as a hint. The chosen one is not in the address: going back would then leave a table with unsaved changes |
| Choices, right | `CargoListGrid` with `useTableEditing` and `TableButtons` ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)). No search and no pages: a list is short |
| Code | Typed only in a new row, as capitals |
| Other names | `namesEdit`, as in the menu |
| Order | A number. A new row gets the highest plus 10 |
| Active | A switch in the cell, which waits for Save |
| New | Not there for a fixed list |
| Delete | Only for own choices, `canDelete` |
| Without `choice-list:write` | The same table without `table`, and the notice "read only" |

There is no "Detail": the table shows everything. After saving, the choices and all `settings` are asked anew.

### Partners

- **Form:** "Partner group" below the name, with a new `ChoiceInput` in `src/common/form`: a `ComboInput` that can be emptied. It offers the active choices and the one that the record had when the form opened.
  `FormSettings` hands them over as `fields.choices('partnerGroup')`, so a form has them without a hook of its own. It also copies the fresh `choices`, and nothing else, into the settings that the list keeps for five minutes:
  otherwise the list shows the code of a choice that was added meanwhile. Its columns stay, because they may be on their way to the backend.
- **Details:** the name of the choice, also of an inactive one. A code without a name is shown as it is.
- **List:** a column "Partner group" after the name, and a filter like those of locations, with all choices, in the address as `partnerGroup=AGENT`. Both take the names from the settings that the list loads anyway, by `useChoices(place)` in
  `src/common/settings`. A user who arranged the columns finds the new one at the end.
  `parsePartnerSearch` and `formatFilters` keep the filter in the address while searching and paging, as for locations, also in the prefetch of `index.ts` and in the query key. A value longer than 20 is ignored.
- **Hidden by the company:** no filter either, and `partnerGroup` in the address is ignored. The column stays a matter of the columns, as for `taxId`.

### `/system`

Nothing is built there, because a system administrator sees no company's choices. The program appears by itself in Programs, the standard menu and the starting roles, and the field in the tab "Logic".

## Options and rules

- **Option:** `partnerGroup: { optional: true }` in `settings/master.yml` lets a company require or hide it, on the screen that exists. Also a column there, and the text `setting.MDM_CMP_PTN.partnerGroup`.
- **Tab "Logic":** a rule can ask for the group, as a text: is, is not, is empty, was changed. **It cannot fill it in:** companies have different choices, and a rule for all of them would stop every save where the code is missing.
  The code is typed, because `/system` may not read the choices.

## History

`Choice` is an entity like others, so each change is recorded with user, time and both values: for a new name `name` and `names` (AC-9). It is read on "Actions of users". `history.json` gets the words for the entity and its fields.
A partner's own history shows the code of the group, not its name.

## Not in this version

- The choice that a new record starts with (rule 11). It needs a new kind of option and no criterion asks for it.
- A fixed list. The rules are built and tested with a list of the tests; the first real one comes with its field.
- The history of one choice on this screen, and moving rows by dragging.

## Rejected alternatives

- **Storing only what a company changed, as for the menu.** The first new name would then be a new row, and the history would lack the old name (AC-9).
- **A call `GET /api/choices/{list}` for forms.** One more request for each form, and a second place that decides who may read a list.
- **A copy of the choices in `master`.** Two tables to keep equal.
- **`master` declares its use only in the file and `platform` looks into the table of partners.** That is SQL across schemas.

## Risks

- **A required group without an active choice** stops every save of a partner. The company can undo both itself.
- **One main name and names by language are two cells.** Whoever changes only "Name" sees the old Vietnamese one stay. This is so for every name (ADR 0028).
- **Whether a choice is used** is only as right as the `ChoiceUse` of each module. The start notices an open list without any, but not a second module that forgot its own.
- **Names in an open list of partners can be five minutes old.** A group that a colleague just added and used shows its code until then, or until a form is opened.
- **Hard to undo:** the codes of the product, once partners have them, and `choices` in the settings once many forms read it.

## Tests

| Criterion | Backend, `ChoiceListsTest` unless named | E2E, `choice-lists.spec.ts` |
| --- | --- | --- |
| AC-1 | `acme` adds and renames; `globex` is unchanged | |
| AC-2 | An added choice is in the settings of partners, in its order | Add one, open a new partner, choose it |
| AC-3 | Adding to the fixed list of the tests is refused; its last active choice stays active | |
| AC-4 | A used one is not deleted, an unused one is; an inactive one is refused for a new partner | Delete is refused in its cell; then inactive, and not offered |
| AC-5 | A partner with an inactive group is saved with another name | Its name is shown, and saving works |
| AC-6 | The settings in `en` and `vi`, and the main name without a translation | |
| AC-7 | An unknown code names `partnerGroup`, for a new and an existing partner | |
| AC-8 | 403 without `choice-list:write`; 403 for reading without `choice-list:read` | |
| AC-9 | Rename: the log has user, time and both names; the partner has the same code | |
| AC-10 | Rename and hide, then run an insert like that of a release: the new one is there, the rest stays | |

- Also: 404 for a list whose program is not in the package (rule 9), a delete at the same time as a save of a partner, filter and paging of partners, and required and hidden as in `OptionsTest`, with the filter gone when hidden.
- Two administrators who add the same code at once: the second gets `inUse` at its row.
- The fixed list of the tests is `test-fixed` in `app/src/test/resources/choice-lists/test.yml`, a new directory, with its rows inserted by the test. Every backend test reads that file, so its field is the invented `testChoice` of `MDM_LOC_LCN`:
  locations have no `RecordFields`, so `Saves` never asks for it. Their settings then have `choices.testChoice` in tests. Its name stands in test messages for `en`, `vi` and `ja`, because every language needs the same keys.
- Existing tests that change: `SettingsTest` (order of the columns), `RolesTest` (the list of buttons, and 16 become 18), `RulesTest.aProgramSaysWhichFieldsItsRecordOffers`, and `settings.spec.ts` (headings).
- Storybook: the screen, the partner form with an inactive group, and a list with old settings after a partner was saved with a new choice.

## Tasks

The JSON above is the contract. Tasks 1 to 3 and 4 to 6 can be done at the same time, the frontend with the mocks of Storybook.

With the commit of the documents, because the hook already fails without it:

- [x] 0. `scripts/spec-check.mjs`: `choice: 'code-lists'` in `FEATURES`, and `[/Choice|choice/, 'choice']` first in `DEFAULTS`

Backend:

- [ ] 1. Declarations, table, `ChoiceSave`, the three calls, program, menu, rights, `api.md`, `schema.md`, and in ADR 0035, "State", that choices are deleted outside the frame (AC-1, 3, 6, 8, 9, 10)
- [ ] 2. `common/choices`, the check in `Saves`, `choices` in the settings (AC-2, 6)
- [ ] 3. `partnerGroup` in `master`: column, body, filter, option, `RecordFields`, `PartnerGroupUse`, and the label `fields.partnerGroup` in `programButtons.json` of the frontend in both languages, which the hook asks for (AC-2, 4, 5, 7)

Frontend:

- [ ] 4. `choices` in the settings, `useChoices`, `ChoiceInput`
- [ ] 5. The screen, `pages.ts`, `page-ids.json`, texts in both languages, words of the history, stories. One of them opens the screen with `at('ADM_SYS_MCD')`, in the same commit as `pages.ts`
- [ ] 6. The group in the form, details, column and filter of partners, the copy in `FormSettings`, and the headings in `settings.spec.ts`

Together:

- [ ] 7. `V26` with the choices of "Partner group", after the open question
- [ ] 8. E2E of AC-2, 4 and 5, and the feature table in `app-document/README.md`

## Open question

1. **Which choices does "Partner group" start with?** The business document does not say. Proposal: Direct customer (`DIRECT`), Forwarder (`FORWARDER`), Overseas agent (`AGENT`), Carrier (`CARRIER`), Other vendor (`VENDOR`). They are only for
   people: when the program must know that a partner is a carrier, that becomes a field of its own.
   **Only `V26` waits for the answer.** Until then the list is empty, a company can fill it itself, and a later release adds the choices without loss.
