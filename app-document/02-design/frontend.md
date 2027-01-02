# Frontend

- **Status:** Approved by the owner on 2026-12-24

What `src/common` gives every module, and how a feature calls the backend. Reasons are in the [decisions](decisions/).
The backend's side is in [Architecture](architecture.md). States: **Built**, **Planned**.
More: [structure, tabs and tests](frontend-structure.md), [failures, logs and reports](frontend-errors.md),
[screens for administration](administration-screens.md), [history](history.md), [menu](menu.md).

## A call, from the screen to the backend

```mermaid
flowchart LR
    screen[Component] --> hook["hooks.ts"]
    hook --> queries["queries.ts"]
    hook --> api["api.get / post / put"]
    api --> forward["Next: /api"] --> backend[Backend]
    layout[Server rendering] --> queries
    layout --> server["serverFetcher"] --> backend
```

| File of a feature | Holds |
| --- | --- |
| `types.ts` | The request and the response of the feature |
| `queries.ts` | The key and the path of each read. Used by the server too, so it never imports the browser client |
| `hooks.ts` | The only thing components call: `usePartnerList`, `usePartner`, `useSavePartner`. A hook that creates calls `api.create` with `useSaveKey()`, for a table `useTableSaveKey()`, so that a save sent twice makes one record ([ADR 0023](decisions/0023-saving-twice.md)) |

A hook that writes also updates the cache. What happens on the screen afterwards stays in the component.

An answer is reused for **five minutes**, in memory only. A reload or another account starts empty, so no business data stays
on the device. A change made by somebody else can therefore appear five minutes late in a list. A record is the exception:
it is forgotten when its form closes, so an edit always starts from the version the backend holds.

## Requests and responses

The names and shapes are the backend's, in `src/common/api/types.ts`.

| Need | Backend | Frontend | State |
| --- | --- | --- | --- |
| Success body | `Envelope` | `Envelope<T>`: `data`, and `meta` for paged lists | Built |
| List request | `PageQuery` | `PageQuery`: `q`, `page`, `size` | Built |
| Request body | A plain record | A plain type, such as `PartnerInput`. No wrapper: company and user come from the token | Built |
| Refusal body | `ApiError`, thrown as `Problem` | `ApiError`, thrown as `ApiFailure` | Built |
| Texts of a refusal, in the user's language | `message`, also for each field | Shown as they come | Built |
| Following one request | `X-Trace-Id` | Forwarded to the browser, and shown to the user after a 5xx | Built |
| Types generated from OpenAPI | Planned | Planned | Planned |

## Failures

`useErrorText()` is the only place that turns a failure into text.

| Answer | What the user gets |
| --- | --- |
| 401 | The token is renewed once and the call repeated. If that fails, the sign-in page, which says that the session has ended |
| A refusal | The backend's `message`. After a 403 the shell also asks for `/api/context` again: a right was taken away |
| A screen, a list or a record that cannot be read | A page in the tab: the status, what happened, what to do, and a way home; with "Try again" where that may help. A list that is shown keeps its rows, with a message |
| Look of a refusal | 401, 403 and 409 are a warning, because the user or an administrator can solve them; every other status is an error. The status is shown |
| 409 `staleVersion` | `SaveFailure`: the message, and a button that loads the new version after a question |
| 409 `settingsChanged`, `settingsMissing` | The same, with a button that loads the new settings. Nothing that was typed goes |
| A refusal of a field | The backend's `message` of that field, beside it |
| No answer | A read is tried twice more, then our own `errors.noAnswer`. A write is not repeated |
| An answer that is not the backend's, such as a proxy's | `errors.unknown` |

## Texts

Which languages a user can choose comes from the backend: `useLanguages()` of `src/common/languages`. How one is added: [Backend](backend.md#add-a-language).

One file per language and namespace: `messages/en/partner.json`, `messages/vi/partner.json`. The file name is the first part
of the key, so `useTranslations('partner')` reads that file and `t('common.save')` reads `common.json`.

| File | Holds |
| --- | --- |
| `common` | Words shared by screens, such as Save and Search |
| `errors`, `fieldErrors` | Only what the backend cannot say: no answer, and checks made before a call |
| `app`, `shell`, `theme` | The product name, the frame around the screens, the theme switch |
| `login`, `partner` | One screen or feature each. A new one gets its own file |

- English is the source of truth. `pnpm run i18n:check` fails when a file or a key is missing or extra in Vietnamese, or when a
  file is broken or in a place that is not loaded.
- `src/i18n.ts` finds the files when the app is built. There is no list to keep.
- Every page still receives all the texts of its language. Sending only what a page needs is not built.

## Theme

The look follows Atlassian's products: a white work area, quiet grey surfaces, one blue for actions, thin borders, dense
text of 14 px. The colours are our own set in the same spirit; no Atlassian font, logo or component is used.

- **One list of colours**, in `app/globals.css`, under the names shadcn/ui expects. Each holds a light and a dark value with
  `light-dark()`, so a component names a colour once and needs no dark version. The stock Tailwind palette is removed: a
  class such as `bg-white` or `text-red-500` does not exist and fails the lint.
- **Surfaces**, back to front: `sunken`, `background`, `card`, `popover`.
- **Meaning**: `destructive`, `success`, `warning`, `info`, each with a `-subtle` background, for status labels.
- **Light, dark, or as the device.** The choice is in the cookie `theme`, so the server draws the right one at once.
- Text has a contrast of at least 4.5 to 1 and the outline of a control 3 to 1, in both.
- ESLint sorts and wraps the class names and refuses unknown or conflicting ones; `pnpm run lint:fix` does the formatting.

## Text

**Built.** One typeface, **Inter**, for English and Vietnamese. It is made for small text on screens and has digits of one width. It is
downloaded when the application is built and served by us, so no user's browser calls Google; the build needs the internet.

| Use | Class | Size / line |
| --- | --- | --- |
| Title of a screen | `text-xl font-semibold` | 20 / 28 |
| Title of a card or dialog | `text-base font-semibold` | 16 / 24 |
| Everything else: fields, tables, menus, buttons | none, or `text-sm` | 14 / 20 |
| Table headings, hints, status labels | `text-xs font-medium` | 12 / 16 |

- `text-lg` and `text-2xl` are for the pages without a tab: sign-in and errors.
- Weights: normal, medium, semibold. Other sizes and weights do not exist and fail the lint.
- Digits in tables and inputs have one width, so amounts line up. An amount is aligned to the right.

## Addresses

**Built**, asked for by the owner on 2026-12-23. Reasons: [decision 0013](decisions/0013-addresses.md) and, for the url, [ADR 0032](decisions/0032-the-url-of-a-program.md).

```text
/u/{n}/{lang}/{url}?{search}

/u/0/vi/roles/5
/u/0/vi/partners?q=blue&page=2&open=5
```

| Part | Meaning |
| --- | --- |
| `{n}` | The account in this browser, as Gmail does |
| `{lang}` | `en` or `vi`. It wins over the cookie, which remembers the last choice for the sign-in page |
| `{url}` | The url of the program, set on the screen Programs, then `/` and the record's id. The url alone is the list; `/new` is a new record, `/new?from=5` one that starts as a copy. A program without a url, the profile and the trial pages have their code here |
| `{search}` | What a list is showing: `q`, `page`, `size` when the user chose the rows on a page, its filters, and `open`, the record beside it. A user can edit, bookmark and send it |

Inside the application a target is `{tab}?{search}`, with the code: `MDM_CMP_PTN`, `ADM_ORG_ROL_5`, `ADM_ORG_ROL_new`. So no screen knows a url, and an address with the code still opens: it is
redirected to the one with the url. A tab is known by `{tab}`, and by `i` when the same one is open more than once: `MDM_CMP_PTN?i=2` is the second copy. What the copy opens in
its own list stays in it; the screens do not know about `i`. Changing the language or the search keeps the same tab open; each tab remembers its own search,
also after a reload. The menu leads back to an open tab as it was left: of several copies to the one that is shown, else the first. Pages count from 1 in the address and from 0 in the API.
An invalid value is ignored, never an error. An unknown `{url}` answers 404, also one of a program that this user may not open. The access cookie is bound to `/u/{n}`.

An address without account or language is redirected to the complete one, with its search: `/partners?q=blue` becomes
`/u/0/en/partners?q=blue`. Home is `/u/0/en`.

System administrators have `/system/{lang}/{page}?{search}`, without an account ([ADR 0024](decisions/0024-system-address.md)). Inside
`src/system` a target is `{page}?{search}`, opened with the same `AppLink` and `useNavigate`: the frame says which site it is.

| Where | What it does |
| --- | --- |
| `common/navigation/address.ts` | The only file that knows the form; `tabName` and `parseTab` are the only ones that know `{tab}`, `urlOfTab` and `tabOfUrl` turn it into what the address shows and back. Its part for `{search}` is `search.ts`, imported only through it |
| `common/navigation/urls.ts` | The urls of the programs of this user. One that is changed does not close the page that a user has open |
| `shell/pages.ts` | **Says which page opens for which code.** `RECORD_PAGES` holds those of one record in a tab. `/system` has its own, `system/shell/pages.ts`, because the two sites share no pages |
| `index.ts` in the folder of a page | The page: its component and what the server loads for it. |
| `can` of a screen | Whether the user has a control, as `can('partner:write')`. Draw only the buttons it allows |
| `buttons` of a screen | What was set for it on the screen Programs ([Buttons](buttons.md)). `PageButtons` draws them above the list and in the panel, and `useRowButtons` gives them to `more` of `useRecordActions`. A new screen passes them on in all three places. New, Edit and Save are not among them |
| A list | Gets `search`, reads it with `parseListSearch`, and changes it by going to a new address |

## Which page a program opens

The owner decided on 2026-12-27 that the code of the program says it ([ADR 0033](decisions/0033-the-page-is-found-by-the-code.md)).

```ts
// src/shell/pages.ts
MDM_CMP_PTN: partners, // from '@/modules/master/partner'
```

| Rule | |
| --- | --- |
| `src/shell/pages.ts` | The code of the program and its page |
| The code that counts | The one that is shown: `alias` when a system administrator changed the code, or else `code`. `shownCode` gives it. Everything else inside uses `code`, which never changes for a program of the product |
| A code that is not there | 404, "This page does not exist". So a program can be added before its page is deployed |
| One page for two programs | Two lines, as for `ADM_MNU_ROL` and `ADM_ORG_ROL`. The page gives no right: whoever opens it still needs the rights that its calls ask for |
| No program | The profile and the trial pages stand in `OWN_PAGES`, by what is in the address |

`scripts/spec-check.mjs` asks for a design and a story for each code in `PAGES`. After a change of `pages.ts`, `node scripts/page-ids.mjs` writes the codes to
`src/common/navigation/page-ids.json`, by which `/system` marks programs without a page. `pnpm run check` fails when that was forgotten.

## Narrow windows

**Built.** Required by the owner on 2026-12-28: every screen of both sites works in half of a window and on a phone, down to 390 px.

- Only tables and strips of tabs scroll sideways. Everything else wraps, or stands below what it stood beside.
- A screen asks how wide **its place** is, never how wide the window is: `@md:` and `@max-3xl:`, not `md:`. The tab, the list and each part of a
  record are such places (`@container`). A side panel is narrow in a wide window too, and the window says nothing about that.
- Write the narrow form first, one column, and add columns with `@md:grid-cols-2`. A row of buttons has `flex-wrap`.
- Only the shell, the sign-in and the dialogs, which stand in the window itself, use `md:` and `lg:`.
- `narrow.spec.ts` opens every screen at 960, 640 and 390 px and names whatever does not fit. A new screen gets a line there, on its site.

## Where a record opens

**Built** ([ADR 0026](decisions/0026-where-a-record-opens.md)). In a side panel over its list, or, when it is large, in a tab.

| Part | Does |
| --- | --- |
| `useRecordPanel(code, search)` | Which record is open, from the address. Asks before text that is not saved is given up |
| `ListWithPanel`, `RecordPanel` | The list with the panel over it; its title, tabs and "Edit". `wide` only for the programs of `/system`: half of the page, and a click on the list closes it. Where the tab is narrower than 768 px, the panel covers the whole list |
| `PanelButtons` | Whatever else a part of the panel can do, drawn in the row at its bottom right, the main button last. Write it where the action belongs, also in a form: `form.Buttons` uses it |
| `CargoListGrid` with `actions` | `of` gives the entries of the menu of a right click, the only way to a record, `flip` what a double click or Enter does on a row that only holds others, such as an area above its programs. The menu is drawn by gridnova with `data-id="action-row-{key}"`. `useRecordActions` gives "Detail", which opens the panel; `more` adds only what can be done nowhere else |
| `useTableEditing`, `CargoListGrid` with `table`, `TableButtons` | Cells are edited one by one, wait in the table, and "Save (n)" sends all in one call ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)). **The way of every table that is edited.** A column says with `edit` how: text, `number`, `options` (with `several` for any number of them), `tree`, `names` (a name for each language) or `toggle` (drawn with `CellSwitch`), with `required`, `most`, `check` and `when`. `blank(n)` makes a new record, `submit({added, changed, before})` calls the backend, and `question` changes what is [asked before it](#the-question-before-saving). `CustomerList.tsx` is the example |
| `TableButtons` with `add` and `rows` | A "New" that does something else, such as a row at a place in a tree, and with `rows` a "Delete" for the row that the user is on. `canDelete` and `deleteText` of `useTableEditing` say which rows, and what it means; the menu of the row then has it too, and `submit` gets them as `deleted`. No such button is ever drawn in the grid |
| `useTreeRows` | The rows of a tree with `table`: what waits stays in its place, also below a closed level. `MenuEditor.tsx` and the programs use it |
| `opened` in the `index.ts` of a page | The server loads the open record too |
| `form.Fields`, `form.Buttons` | The fields rest while they are saved; Cancel and Save |
| `confirm` of `form.Frame` | What is [asked before saving](#the-question-before-saving) |
| `useRecordTab` | The title and address of a record in a tab |

### The question before saving

Every save asks first, at both sites, by the owner's wish of 2026-12-26. It is built into `form.Frame` and `useTableEditing`, so a new screen has it without
a line of its own: "Save? What you entered will be saved.", and for a table how many rows. It comes when the fields are in order, and Enter answers it.

A screen changes only what it wants to say, with `confirm` of the frame or `question` of the table:

| Given | Asked |
| --- | --- |
| Nothing | The usual question |
| `t('myMessage')` | The same with this message |
| `{ title, text, action, danger }`, each may be left out | The same with these. `danger` makes the button red, and Enter does not press it |
| A function that gives one of these, or nothing | As it says for what is saved now, such as another time zone of an office |
| `false`, for a form only | None. For what saves no record: signing in, a password, the link of a first administrator |

There is one question, never two: a screen that has a warning puts it into this one.

Offices, users and partners are in panels, roles in tabs. At `/system`, tenants are in panels, with
`useSystemPanel(page)` in place of `useRecordPanel`. The menus of both sites, and the programs, customers, packages and administrators of `/system`, are changed in the list;
their panel is for reading, and for actions such as suspend. The trial page `RECORD_TRIAL` shows one record both ways.

What to know about a table that is edited:

- gridnova closes an open cell and forgets its undo whenever it gets other rows, columns or options. So `useTableCells` gives it new rows only after the cell is closed, and a row that waits stays the same object.
- What is typed goes into copies (`TableLine`), never into the objects of the query cache.
- A switch in a cell only shows the value. The grid turns it over, so it is undone, pasted and filled like any other cell.

## Components

shadcn/ui on Base UI ([ADR 0011](decisions/0011-frontend-calls-and-components.md)). **Built**, and every screen uses only these.

| Where | What is there |
| --- | --- |
| `common/ui` | As shadcn/ui writes them: alert, alert dialog, avatar, badge, breadcrumb, button, calendar, card, checkbox, collapsible, combobox, dialog, dropdown menu, empty, field, input, label, popover, progress, radio, select, separator, sheet, skeleton, sonner (toasts), spinner, switch, table, tabs, textarea, tooltip |
| `common/components` | Ours, made of those: `Notice` (a message), `Loading`, `StatusLabel`, `Pager`, `LocaleSwitch` and `ThemeSwitch` (both a `PreferenceSelect`), `ConfirmDialog`, `CopyField`, `DetailList` |
| `common/form` | `useAppForm` with the fields below, `Frame` and `SubmitButton`; `SearchForm` above a list; the checks `required`, `date`, `requiredDate` |

| Field | For |
| --- | --- |
| `TextInput`, `TextAreaInput` | Text |
| `SelectInput` | A short known list |
| `ComboInput` | A long list, searched by typing, with or without accents. With `onSearch` the backend searches |
| `RadioInput` | Two to four choices that should all be seen |
| `TreeInput` | One choice out of two levels, such as a group in its area. A level is opened to choose in it, and the search looks in all |
| `DateInput` | A date without a time. Typed as `23/12/2026`, `23/12` or `23122026`, or picked. Saved as `2026-12-23` |
| `CheckInput`, `SwitchInput` | Yes or no: in a form that is saved, or acting at once |

- Select, combobox and date are fetched when a form draws one, about 85 KB that sign-in does not load.
- Our changes to the files of shadcn/ui: each popup takes its container from `in-tab.ts`, texts are translated, and the toast
  does without `next-themes` and comes in from the right, below the header (its movement is in `globals.css`). Keep them when a component is updated.
- **Storybook** draws every component and every state of a screen, without a backend ([ADR 0027](decisions/0027-storybook.md)).
- **Trial pages** for developers show every component, `COMPONENTS`, the grid with freight lines, `FREIGHT_TRIAL`, and a record in a panel and in a tab, `RECORD_TRIAL`. They exist only
  in a build with `NEXT_PUBLIC_TRIAL=on`.

Icons come from `lucide-react` only. An icon that stands alone in a button needs an `aria-label` on the button; beside a text it
is decoration. Logos and drawings are in `src/common/art`.

## What an option of the company changes

[ADR 0038](decisions/0038-options-act-everywhere.md); the demo in `src/modules/trial/order` is the example.

1. Write the sheet of the module, `opts.ts`: option, choice, and what that hides, requires, renames, asks or does after saving.
2. Put `<OptScreen sheet={…} chosen={record?.choices}>` around the screen, and `choicesQuery` into the `queries` of its `index.ts`.
3. Draw every field and column that any company has. The inputs of a form, both grids, `DetailList` and the question before saving follow the sheet by themselves. Around any other part put `<Opt name="…">`.

Never ask for an option in a screen, but where a sheet cannot reach: `useOpts` then says what is shown, never which choice was made. A field that an option can require has no `required` of its own.

### A gate around the screen of a record

`ScreenGate` in `src/common/gate` is the way into the screen of one record, as `RecordGate` is the way to save it ([ADR 0040](decisions/0040-options-on-screens.md), point 7). **Built**, and used by `src/modules/trial/bl` only; the other screens still have `OptScreen` or `FormSettings`.

```text
open     settings, record and what else it needs are loaded, or there is a page with "Try again" and no form
         first values:  start of the sheet, then afterLoad of the steps
type     change of the steps
Save     hidden fields go back, beforeSubmit of the steps, then require, most, least, the checks of the fields, the question
         RecordGate
after    the saved record in the form, a message, after of the sheet
```

1. `gate.ts`: `screenGate({ … })` with the program, the path of the calls, the sheet, the steps, and how a record becomes values and back. `<ScreenGate of={gate} screen={props}>` around the fields, and `gate.queries` in `index.ts`.
   What else the screen cannot work without, such as what can be charged, goes into `needs`: its queries are loaded with the page, and without a new answer to each of them there is no form either. A part inside then asks that query as usual and draws no failure of its own.
2. What can be said in data stands in the sheet, `opts.ts`. In a gate it can also say:

   | | |
   | --- | --- |
   | `lock: ['shipper']` | Is seen and cannot be changed. `button.delete` for a button |
   | `start: { kind: 'SEAWAY' }` | The first value of a new record |
   | `offer: { kind: ['SEAWAY'] }` | What a list offers. What the record has already stays in it |
   | `'bl.most-packages': { '*': { most: ['packages'] } }` | The number of the option is the limit, `least` for the other end. The option is `.shown()` in the backend |
   | `question: { delete: '…' }` | Other words before a button does something |
   | `hide: ['marksTab']` | A tab, and with it every field that the gate puts there |

3. What depends on other values is a step, one file for each option in `steps/`: `afterLoad`, `change` of a field, `beforeSubmit`. Each gets the values and gives back those that change. It calls nothing and works out no amount.
4. Fields are `form.AppField`, tables `LineTable` with `useLineCheck`, tabs `GateTabs`, buttons that ask `GateButton`. All follow by their name. The columns of a `LineTable` follow only `hide` and `label`.

A `LineTable` by itself has the columns that `lines` of the gate names, "Add line" and "Remove line". What a screen can give it more, as the three tables of freight in `bl/components/freight` do:

| | |
| --- | --- |
| `choices` | What a column offers: of a `choice` it must be one of them, for a `text` they are suggestions. Keep the same object, and give it to `useLineCheck` too |
| `start` | What a new line has, by the lines above it |
| `fillIn` | What else changes in a line when cells of it are typed, pasted or filled. It is written in the same step, so one undo takes back all of it, and it is not asked on undo and redo |
| `worked: true` of a column | The backend works it out. It is only read, and empty from the moment when its line changes until the next save |
| `dependsOn` of a column | The cells that it can be wrong because of. What the backend refused there is taken back when one of them changes |
| `buttons`, `ticks`, `handle` | Buttons of the screen beside Add and Remove, lines that can be ticked, and how a button reads and adds lines, also of another table |
| `inSight` | A fixed number of lines in sight. Without it the table grows with its lines |

Keep what these work out in functions without React, as in `bl/freight`. The lines that make room for a paste are a step of undo of their own.

Settings that change while a form is open are not taken over by themselves. The save and the deletion tell by which ones the form was drawn, and are refused when others count by now, or when one is not named ([Backend](backend.md#add-a-logic-option)); "Load the new settings" draws it again with what was typed.

## Data grid

`CargoDataGrid` in `src/common/grid` wraps gridnova ([ADR 0012](decisions/0012-gridnova-data-grid.md)). **Built.** By the
owner's rule of 2026-12-23 **every table is this grid**, short lists too: `CargoListGrid` for a list to read, `CargoDataGrid` itself for one
that is edited or totalled. ESLint refuses a raw `table` and the shadcn one.

- Import only `CargoDataGrid`, `ColumnDef` and `GridApi` from the wrapper. ESLint refuses gridnova elsewhere.
- `cargoColumns<T>(t)` in `src/common/grid/columns.tsx` makes the columns that most lists share: `text('name')`, `record('code')`
  and `active((row) => row.active)`. The heading is the text of that name in the messages of the screen. Any other column is written out.
- A required column has a `*` in its header. Another mark is `icons.required`, given once in `Grid.tsx`, so that every grid has the same.
- The options are gridnova's, except colours and language. Colours are mapped to ours in `grid.css`; texts, numbers and dates
  follow the language of the application.
- **The row that the user is on is marked** in every grid, by `grid.css`: a screen does nothing for it.
  `--grid-current-row` changes the colour: on `:root` for all grids, on an element around a grid for that one, such as
  `className="[--grid-current-row:var(--color-warning-subtle)]"`.
- **Never ask something of a whole grid, or of the page, with `:has`** in CSS: every key and every scroll then works out the style of all cells anew. What `grid.css` must know of the grid, `markState.ts` writes on it as a class. `:has` of one row or one cell is fine.
- The grid scrolls inside a box of fixed height, `h-96` unless `className` says otherwise. `CargoListGrid` gives a list to read the height of its rows, at most 15, and a `table` always that of 15.
- A scrollbar stands in a grid only while the rows or columns do not fit. It stands beside the rows, below the headings (at full height in Firefox and Safari), and takes its room from the columns, which get a little narrower. No room is kept for it: that looked like an empty column. In a narrow window, where the columns scroll sideways, `CargoListGrid` is higher by that scrollbar, so it brings no vertical one.
- Below every list with pages stands the same `Pager`: on the left the rows on a page (20, 50, 100 or 200) and the number of records, in the middle the numbers of the pages, at most seven
  places. On the right stands where the row that the user is on is in the whole list, such as 101 / 1000; a new row has no such number. A screen gives `onPage`, which gets `{ page, size }`, and puts both in its address. Another number of rows keeps the first row in sight. A new search keeps the number of rows.
- Keep `columns` and `rowData` stable, with `useMemo`: a new array replaces the rows.
- `arrangeable` on a `CargoListGrid` lets each user order, size and hide its columns ([Settings](settings.md)). The columns stand under the code
  of the screen in `settings/<module>.yml` of the backend, with the same names, and the `queries` of the screen include `settingsQuery`.
- **Editing writes into the row objects.** Give an editable grid copies, or it changes the query cache.
- A refused value keeps its editor open with a red ring. The reason shows only when the mouse rests on it, so a screen
  should also show the text it gets in `onValidationError`.
- Excel, PDF, charts and pivot are left out until a screen needs them.

Tried on 2026-12-23 in Chromium with a test page of 10,000 rows: sorting, editing, totals, a refused value, both themes
and languages, and a grid hidden, resized and shown again, or created while hidden. Not checked: other browsers, a screen
reader, touch, pasting from Excel, saving to the backend, and ten tabs with a grid each.

## Known defects

- After signing in on a slow start, a click in the first moment once left the screen behind. A guard is in `links.tsx`; the cause is
  not proven.
