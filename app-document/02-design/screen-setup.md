# Set up this screen: design

- **Status:** Approved (2026-12-28, by the owner), details of the approved settings.md, and built
- **Business:** [Options of a tenant](../01-business/tenant-options.md), rules 3 to 8, 11, 12 and 14
- **Module:** `platform` stores and answers; `src/common/settings` applies; `src/modules/platform/setup` is the mode; `src/shell` joins them
- **Builds on:** [Settings](settings.md), its task 6, and the [configuration file](settings-file.md)

## In short

An administrator opens the real list or form of partners or locations in a mode where a click chooses a field or a column, and a panel beside it
says what the company can set there. New in this task:

| What | Kept as | Reaches |
| --- | --- | --- |
| Columns of the company: order, width, hidden, and a lock | `columns` | The list, for users without columns of their own; with the lock, for all |
| Name of a field or column, in each language | `label.taxId` | Form, list, details, history and refusals of that screen |

What a field is for (`field.taxId.use`, `field.country.initial`) and the rows on a page exist already. The mode shows the same inputs as the options screen.

## The mode

| Question | Decision |
| --- | --- |
| Who | Whoever has `option:read` and `option:write` of the program `ADM_SYS_OPT`, and can open the screen itself. One function says so, `canSetUp(code)`. The backend checks again at every change |
| Entered | "Set up this screen" in the menu "Columns" below the list, and in the section of the screen on `ADM_SYS_OPT`. The second also works for a list that is empty, which has no such menu. Both are drawn only for whoever `canSetUp` |
| Address | `MDM_CMP_PTN?setup=1`, so a link, a reload and Back work. `address.ts` gets `isSetup` and `withSetup`. Without the right it is ignored |
| Left | "Done" in the strip above, Back, or closing the tab. What waits for Save is asked about, as in every form |
| Entered over something not saved | The usual question first, also by the link on `ADM_SYS_OPT`: the form in that tab goes |

The two entrances are not buttons of a program (ADR 0034): they act on the screen itself, like "Columns".

```text
+-----------------------------------------------------------------------------+
| Setting up: Trade partners   [List] [Form]                           [Done] |
+--------------------------------------------+--------------------------------+
|  Code *      [            ]                | Field: VAT number              |
|  Name *      [            ]                |  Our name: Tax ID              |
| +----------------------------------------+ |                                |
| |VAT number  [            ]    Required  | |  VAT number (Tax ID)           |
| +----------------------------------------+ |  [ Required              v ]   |
|  Address     [            ]      Hidden    |  From: this screen             |
|  Email       [            ]                |                                |
|                                            |  Name [English v] [VAT number] |
|                                            |  [Back to our name]     [Save] |
+--------------------------------------------+--------------------------------+
```

### What is drawn

- **List:** the list from its own code, with the first page of the company's records to look at. It has the columns of the company, not those of the administrator. The search with
  its filters and buttons, the menu of a row and the pages are not drawn, so nothing there can be pressed and "New" has no shortcut.
- **A list without records,** or one that could not be loaded, still has its grid. Otherwise a new company could not arrange it.
- **Form:** the form for a new record, from its own code. Its inputs are inert, and Save is not drawn. A hidden field is drawn too, marked "Hidden". Otherwise nobody could bring it back.
  It starts anew after each change of a field, so "Required", "Hidden" and what is offered first are seen at once.
- No record can be saved in this mode.

### Choosing

| Chosen | The panel shows |
| --- | --- |
| Nothing, on "List" | All columns in their order, also the hidden ones, each to choose; "Users follow these columns" (the lock); rows on a page |
| Nothing, on "Form" | All fields that can be set, each to choose |
| A column, by its heading or in the panel | Hidden, name |
| A field, by a click on it or in the panel | What it is for, what is offered first, name: whichever it has |

- Fields are chosen by a button over each one, so Tab and Enter work too. A field with nothing to set, such as "Active", has none.
- Columns are moved and widened in the grid, as a user does it. A `fixed` column has no "Hidden".
- One name counts for a field and its column, so it can be changed in either place.

### Saving

| Change | Counts |
| --- | --- |
| A choice from a list: use, offered first, rows on a page | At once, as on `ADM_SYS_OPT` |
| Columns with their lock; a name | With Save, which asks first, as every save. There is Discard. A drag must not reach everybody halfway. They are one draft and one Save, but a call for each value: when one is refused, those before it are saved, and the rest still waits |

"Back to the product's" deletes the value, also after a question. The last one who saves wins, as for every option.

### Where a value comes from

A line "From" below each value: **this screen**, **Lists, shared by 6 screens** (the block, with its number), or **the product**. The browser takes it from
`GET /api/options`, which has the value of each place. A new resolving is not needed.

When the administrator has columns of their own, the panel says so: they will not see the company's until they choose "Back to the company's columns".

## Storing

In `setting_value`, without a migration. `place` is the code of the screen, `login_id` is empty.

| `name` | `value` | `locked` |
| --- | --- | --- |
| `columns` | `[{"name": "code", "width": 120, "hidden": false}, {"name": "taxId", "width": null, "hidden": true}]`, the shape that a user's own have | Users follow it |
| `label.taxId` | `{"en": "VAT number", "vi": "Mã số thuế GTGT"}`, at least one language | Never |

- **What can be renamed:** every name under `columns` or `fields` of the screen in `settings/<module>.yml`. Nothing is added to the declaration.
- **A language without a text has our name.** So one language can be changed alone.
- **A text** is trimmed, 1 to 60 characters, without `{`, `}`, `<` and `>`: they mean something in the messages of the frontend.
- **Languages** are those of the configuration ([ADR 0029](decisions/0029-languages-by-configuration.md)). A call or a file with another is refused, a backup leaves it out, so `OptionValues` checks them and not `Names.checked`. A text of a language that was taken off the list stays and is not seen.
- Two fields may get the same name. That is the business of the company.
- `SettingType` gets `columns` and `label`. Neither is among the `values` of `GET /api/settings/{place}`.

The product can lose a column, and the configuration a language. One of them must not cost a company its whole arrangement:

| Where the value is | What is gone, or wrong |
| --- | --- |
| In a call, or in a file that is loaded | The whole is refused (rule 12) |
| In a backup that is restored | Left out and named (rule 11), such as `MDM_CMP_PTN columns: fax`. The rest is restored |
| Stored, and only read | Ignored, as for the columns of a user today |

The download has only what counts today, so it can be loaded again today. A backup keeps what is stored.

## Resolving

1. **Columns.** Locked: the company's for everybody. Else the user's own arrangement as a whole, else the company's, else the product's. This is in `SettingResolver` already.
2. The two are not mixed. A user who arranged the list keeps it when the company changes its own; "Back to the company's columns" undoes that.
3. A lock hides the user's own arrangement and does not delete it. The button "Columns" stays: its entries are off, and a
   line says that the company decides. Only "Set up this screen" works, or nobody could get there to unlock.
4. A column new in the product stands at the end and is shown, also in a locked arrangement.
5. **Names.** The company's in the language of the reader, else ours.

A hidden *field* leaves the column of the list as it is, and a hidden *column* the field. They are two questions, and the panel shows both.

## How a name reaches a screen

The screens take their texts from `messages/{lang}/partner.json`, and the names of the fields are the keys there. So the company's names are put **over those keys**, for one tab:

```mermaid
flowchart LR
    page["index.ts of the page<br/>names: 'partner'"] --> tab["The tab, in src/shell"]
    settings["GET /api/settings/MDM_CMP_PTN<br/>labels: {taxId: 'VAT number'}"] --> tab
    tab -->|"messages, with partner.taxId replaced"| all["t('partner.taxId') in form, list,<br/>details, history, refusals"]
```

- `src/common/settings/ScreenNames.tsx` is a second `NextIntlClientProvider` around the page, drawn by `CompanyScreen`. No screen asks for a name.
- The server has loaded the settings with the page, so the first HTML has the right names. For a tab opened later, `CompanyScreen` shows `Loading` until they are known, only for a
  page with `names`, and asks for the `queries` of the page at the same moment. So no name changes before the eyes of the user. When asking fails, ours stand there.
- **An open form keeps its names (AC-14):** `FormSettings` puts the labels it started with around the form, as it does with its fields.
- Only names listed in the declaration are taken over. "Active" is not one: the same text also names a state.

| Place | How it follows |
| --- | --- |
| Form, list, details | By the messages |
| Refusals | They stand at their field. `SaveFailure` names a field that is not drawn by the messages |
| History of a record | `Changes` looks in the texts of the form first, then in `history.json`. Locations are added to `NAMED_BY` |
| `ADM_SYS_OPT`, and what a file or backup would change | The backend writes "VAT number (Tax ID)" |
| `ADM_LOG_ACT`, rules and buttons in `/system` | **Our names.** They are about many screens, and a system administrator does not see the options of a company |

**Our name on hover:** `useOurName()` gives a function that answers our name of a field where the company has another. The labels of `src/common/form` and the entries of `DetailList` set it as `title`, `CargoListGrid` as
`headerTooltip` of gridnova. `DetailList` gets a `name` for each entry, given once by the two panels. A touch screen has no hover; the panel of the mode always writes our name.

## Calls

No new path and no new access rule. Refusals that are not named stay as they are.

| Method | Path | Change |
| --- | --- | --- |
| GET | `/api/settings/{place}` | `labels`, in the language of the caller |
| GET | `/api/options` | Options of the types `columns` and `label` in the subject of their screen; `locked` and `columns` in the option `columns` |
| PUT | `/api/options/{place}/{name}` | `name` can be `columns` or `label.{field}`; `locked` in the body |
| DELETE | `/api/options/{place}/{name}` | The same names. For `columns` the lock goes too |
| GET, PUT, POST | `/api/options/file`, `/differences`, `/backups/...` | `locked` in the file; `columns`, `nowLocked` and `thenLocked` in a difference of the type `columns` |

### The contract

`GET /api/settings/MDM_CMP_PTN`. `labels` has only what the company renamed; `{}` for nothing:

```json
{ "place": "MDM_CMP_PTN", "values": { "page-size": 50, "field.taxId.use": "required" }, "popups": {},
  "columns": [{ "name": "code", "width": 120, "hidden": false, "fixed": true }],
  "ownColumns": false, "columnsLocked": true, "labels": { "taxId": "VAT number" } }
```

`GET /api/options`, the subject of one screen. `locked` and `columns` stand only in an option of the type `columns`, so the others are as today:

```json
{ "place": "MDM_CMP_PTN", "label": "Trade partners", "options": [
  { "name": "field.taxId.use", "label": "VAT number (Tax ID)", "help": "...", "type": "choice", "choices": ["optional", "required", "hidden"],
    "min": null, "max": null, "initial": "optional", "value": "required", "screens": [] },
  { "name": "columns", "label": "Columns", "help": "...", "type": "columns", "choices": null, "min": null, "max": null,
    "initial": [{ "name": "code", "width": null, "hidden": false }, { "name": "taxId", "width": null, "hidden": false }],
    "value": [{ "name": "taxId", "width": 160, "hidden": false }, { "name": "code", "width": 120, "hidden": false }],
    "screens": [], "locked": true,
    "columns": [{ "name": "code", "label": "Code", "fixed": true }, { "name": "taxId", "label": "VAT number (Tax ID)", "fixed": false }] },
  { "name": "label.taxId", "label": "Name of VAT number (Tax ID)", "help": "...", "type": "label", "choices": null, "min": null, "max": 60,
    "initial": { "en": "Tax ID", "vi": "Mã số thuế" }, "value": { "en": "VAT number" }, "screens": [] } ] }
```

- `initial` of a `label` is our name in every language, `value` what the company wrote. `value` is null when it wrote nothing.
- `value` of `columns` is filled up as in `Settings`: no column that is gone, and new ones at the end.
- Order: the options of today, then `columns`, then the labels in the order of columns, then fields. A screen without `columns` and `fields` has none of these.

`PUT /api/options/MDM_CMP_PTN/columns`, then `PUT /api/options/MDM_CMP_PTN/label.taxId`, both 204:

```json
{ "value": [{ "name": "taxId", "width": 160, "hidden": false }, { "name": "code", "width": 120, "hidden": false }], "locked": true }
```

```json
{ "value": { "en": "VAT number", "vi": "Mã số thuế GTGT" } }
```

| Wrong | Answer |
| --- | --- |
| Column unknown or twice; width not 40 to 2000; `fixed` and hidden | 400 `validation` at `value[1].name`, `.width` or `.hidden` |
| Text empty, too long or with one of the four characters; no language, or one that we do not have | 400 `validation` at `value` |
| `locked` true for anything but `columns` | 400 `validation` at `locked` |
| A name that is not declared | 404 `notFound` |

A missing `locked` means false. Columns that are left out of the list stand at the end, shown.

### File, backups and differences

- An entry is `{"value": ..., "locked": true}`; `locked` is left out when it is false. `format` stays 1: older files and backups are read as before.
- Two entries are equal when value **and** lock are. Loading and restoring write both. Today the lock would be lost.
- `locked` on another option is refused in a file, as a wrong value is. A refusal stands at the option, `sections.MDM_CMP_PTN.columns`, as today.
- `columns`, `nowLocked` and `thenLocked` are left out of a difference of any other type. So answers and tests of today stay as they are.

```json
{ "place": "MDM_CMP_PTN", "placeLabel": "Trade partners", "name": "columns", "label": "Columns", "type": "columns",
  "now": null, "then": [{ "name": "taxId", "width": 160, "hidden": false }], "nowLocked": false, "thenLocked": true,
  "columns": [{ "name": "taxId", "label": "VAT number (Tax ID)", "fixed": false }] }
```

`useValueText` writes these values for people: "VAT number (160), Code, Email (hidden); users follow it" and "English: VAT number; Tiếng Việt: Mã số thuế GTGT". Never JSON.

## In the code

| Where | What |
| --- | --- |
| `SettingDeclarations.Place` | `own()` stays as it is. `settable()` is `own()` with `columns` and the labels. `OptionPlaces.find` and the list of options use it |
| `SettingResolver` | `labels(screen, locale)` |
| `OptionValues`, new in `application.service` | `accepted` checks what is sent, refuses at the wrong field and answers what to store. `readable` answers what counts of a stored value, and what was dropped. The simple types go on to `Setting.allows` |
| `OptionServiceImpl`, `OptionFileServiceImpl` | Ask `OptionValues` in place of `allows` |
| `SettingServiceImpl` | Takes its check of columns and the filling up from there too. Its refusals stay at `columns[1].name` |
| `messages/{language}/master.properties` | `setting.{place}.{field}` for every column too: today only the fields have one |
| `scripts/spec-check.mjs` | These texts must equal those in `messages/{lang}/{names}.json` of the frontend, or hover and options screen would say two names |
| `Page` in `src/common/navigation/page.ts` | `names?: 'partner'`, and `form?: ComponentType`, the form for a new record without its panel, exported by the file of the form |
| `src/common/settings/setup.ts` | A context: `canSetUp`, which `src/shell` works out from the programs of the user, and in the mode what is chosen, how to choose, and the draft of the columns |
| `CompanyScreen` in `src/shell` | Drawn by the tab for a page with `names`. Draws the mode, and gives the list in it an empty `search`. It keeps the `search` that it draws: when `setup` comes or goes and `useUnsaved` knows something in this tab, the old one stays and it asks, as `useRecordPanel` does. "Stay" puts the old address back. The panel of the mode reports its draft with `useReportUnsaved` |
| `SearchForm` | Draws nothing in the mode, so its children, the filters and buttons, are not there either |
| `FormSettings` | In the mode it does not keep its first answer: it takes the values from `GET /api/options`, says that no field is hidden, and starts the form anew when one changes |
| `src/common/form` | One wrapper, `SetupTarget`, around each kind of field. Outside the mode it draws only its children. In it, the button and the marks "Required" and "Hidden". `Buttons` draws nothing |
| `CargoListGrid`, `useColumnSettings` | In the mode they take the columns from that context and hand changes back to it. A change made in the panel starts the grid anew, as "Back to the company's columns" does. The grid is always drawn, without `actions` and `Pager` |
| `ColumnMenu` | Drawn also when the columns are locked, and has the entrance |
| `src/modules/platform/setup` | The strip and the panel. They use `OptionChoice` of the options screen |
| `ADM_SYS_OPT` | Leaves out the types `columns` and `label`, and has the link "Set up this screen" in the section of a screen that has them |

A later screen gets all this with its declaration, its texts, and `names` and `form` in its `index.ts`.

## Both sites

`/system` gets nothing: it has no options of a company, and the owner decided that system administrators neither see nor change them. The shared forms, grids and
`DetailList` are used there too, so its tests run as well: without the contexts they must be as before.

## Not in this version

| Left out | Why, or when |
| --- | --- |
| "Try" as a chosen role | Nothing set here depends on a role |
| Read-only fields | No company asked. `field.{name}.use` could get a fourth value |
| Frozen columns, sorting, height of rows; order of the fields in a form | No company asked |
| Buttons and popups | Buttons are done by [ADR 0034](decisions/0034-buttons-are-data.md); no popup needs settings |
| Names of buttons, states and headings; names on `ADM_LOG_ACT` | Not fields of one screen |
| Users, offices, roles | They declare neither columns nor fields yet |

## What differs from settings.md

- "The data shown is an example": the list shows real records, only to read. Whoever sets it up may see them anyway, and made-up ones would be a second set to keep for each screen.
- "Nothing is asked again": a browser that is open already asks for the settings of a screen again after at most five minutes, or when its tab is refreshed. It is so today for columns.

## Risks

- **A name can mislead:** "Tax ID" called "Phone" is still checked and sent as a tax id. Our name on hover, in the panel and on the options screen is the answer.
- **A lock takes something away** that users arranged. The question before saving says so.
- **A field drawn by hand** without `src/common/form` would not be found in the mode. ESLint already forbids that.
- **Hard to undo:** the two names and shapes in `setting_value`, because files and backups hold them.

## Rejected alternatives

- **A name as a text for each language in a row of its own.** More rows, and a language would become part of the name of an option.
- **All names of a company in `GET /api/context`.** They would reach `ADM_LOG_ACT` too, but each page would load the names of all screens, against AC-7.
- **A call of its own for the mode.** `GET /api/options` has nearly all of it, and two answers about one value can differ.
- **Every drag saved at once,** as for a user. Everybody would see the list halfway.
- **The mode kept in memory** instead of the address. The options screen could not link to it, and a reload would end it.

## Tests

| Criterion | Backend, `OptionSetupTest` | E2E, in `options.spec.ts` (in globex, one after the other) |
| --- | --- | --- |
| AC-1 | Columns and a name of acme are not in globex | |
| AC-2 | Without values: `labels` is `{}`, and the columns are those of the product | |
| AC-3 | A user gets the company's columns and names at the next request; their own columns go first, unless locked; own ones come back after unlocking | The administrator moves, hides and locks a column; a viewer sees that, and cannot arrange. The administrator gets in again and unlocks |
| AC-4 | `option:read` alone is refused | Without `option:write`, or without the program Options, there is no entrance and `?setup=1` shows the usual screen; without the screen itself, `ADM_SYS_OPT` has no link |
| AC-5 | Each row of the table of wrong values, and the old value stays | A refused name stands at its input |
| AC-6 | The history has both values, and the lock | |
| AC-9, AC-10 | File and backup bring back columns, lock and names; a file without `locked` is still read; an unknown column or language is refused in a file, and left out and named from a backup | The differences are words, not JSON |
| AC-14 | | A form that is open keeps its names and fields; one opened later has the new ones |

Also: a name in one language only, in both languages of the reader; a stored column that the product no longer has; a language taken off the list; the resolving as unit tests. E2E: a renamed field in form, list,
details and history, with our name on hover; a field hidden, marked at once and brought
back in the mode; `list.new` does nothing there; Back, "Done" and the link on `ADM_SYS_OPT` with something not saved, with one question each. Stories: the mode on list and form, for both
screens, and on a list without records; a tab whose settings come late. The E2E of `/system` run unchanged.

## Tasks

The contract above lets both sides start together. The frontend works with its stories, whose answers are the examples above, until B2 is there.

Backend:

- [x] B1. First `OptionValues`, which the others need. Then `columns` and `label` in the declaration, `labels` and the company's columns in `GET /api/settings`, texts of all names (AC-1, AC-2, AC-3)
- [x] B2. Setting, resetting and listing them, with every refusal (AC-4, AC-5, AC-6)
- [x] B3. The lock in file and backups, and the new fields of a difference (AC-9, AC-10)

Frontend:

- [x] F1. `ScreenNames`, `names` of the two pages, our name on hover, history, the frozen names of a form (AC-3, AC-14)
- [x] F2. The mode: address, entrances, strip, choosing, the panel with the inputs that exist (AC-4)
- [x] F3. Columns with their lock, and names, in the panel (AC-3, AC-5)
- [x] F4. The options screen and the differences for the two new types (AC-9)

Together, last:

- [x] T1. E2E, the check in `spec-check.mjs`, `api.md`, and the marks in `settings.md` and `app-document/README.md`
