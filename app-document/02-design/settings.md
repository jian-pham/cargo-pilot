# Settings of the application, a screen and a popup: design

- **Status:** Approved (2026-12-24). The owner asked for a general level that every screen follows, a level for each screen that goes
  before it, the same for popups, acting on forms, grids and buttons, and for an answer to screens that are configured apart but share
  points. What is built is ticked under [Tasks](#tasks-in-this-order).
- **Business:** [Options of a tenant](../01-business/tenant-options.md)
- **Module:** `platform` stores and answers; each module declares its own; `src/common/settings` applies them

## What goes wrong in existing forwarding systems

Seen in two of them, as observations about design:

| Seen | Answer here |
| --- | --- |
| Hundreds of options in one flat list, all of them text. Most are a yes or no | Each has a type, a default and allowed values, in one declaration |
| One wish, such as a default unit, exists many times under many names, once for each screen | Declared once, in a **block** that screens share |
| An office can be entered, but never has an effect | Levels are few, and one function resolves them for everything |
| Many are read by nobody any more; some only by the browser | The check fails for a declared setting that nothing reads. What touches money is applied by the backend |
| Changes of rounding or posting leave no trace | History, and for rules a date from which they count |
| Settings are read one by one, after the screen is drawn | One answer for a screen and its popups, before it is drawn |
| Passwords of other systems stand among the options | Never here |

## The idea in one picture

```mermaid
flowchart LR
    general["1. General<br/>date format, page size"] --> block["2. Block<br/>'money', 'list', 'party'<br/>shared by several screens"]
    block --> screen["3. Screen<br/>ACC_OPR_INV"] --> popup["4. Popup<br/>charge picker"] --> both["5. That popup,<br/>opened from that screen"]
```

**The place nearest to the user's work wins.** A place without a value of its own follows the one before it, also when that changes later.
So the general level alone is enough for a tenant that wants nothing special.

### Example: rows on one page

| Place | Tenant set | A user sees |
| --- | --- | --- |
| General | 50 | 50 on every list |
| Block `list` | nothing | |
| Screen `ACC_OPR_INV` | 100 | 100 on invoices |
| Popup `party-picker` | 20 | 20 wherever it opens |
| `party-picker` from `ACC_OPR_INV` | nothing | 20 |

### The hard part: screens that are apart but alike

A **block** is a named group of settings about one subject, declared once. A screen says which blocks it uses:

| Block | Holds | Used by |
| --- | --- | --- |
| `list` | Rows on a page, load at opening, longest period of a search | Every list |
| `money` | Currency offered first, how a unit price is shown | Invoice, freight, payment |
| `measure` | Unit of weight and volume offered first | Bills of lading, shipment |
| `party` | What the search for a partner offers | Every form with a partner |

- Changing the block changes all screens that use it. The page says which: "used by 7 screens, 2 of them differ".
- One screen can differ in one point and still follow the block in all others.
- A setting that a second screen needs moves from the screen to a block. Its values move with it, by a migration.
- The same holds for a grid or a popup that several screens draw: it is one place with one name, not a copy for each screen.

### Popups

A popup is a place of its own and takes what it does not have from **the screen that opened it**. So a search for partners opened from an
invoice knows the currency of the invoice screen, without a second setting. A popup opened from a popup also asks the screen, never
the popup below it: otherwise the result depends on the way there, and nobody can explain it.

## Who sets a value

| Who | May set | Examples |
| --- | --- | --- |
| Product | The default, in the declaration | |
| Tenant administrator | Everything declared, for the tenant | Required fields, first currency |
| User | Only what is marked as taste, for themselves | Width and order of columns, rows on a page |

At one place the user's value goes before the tenant's. Between places the nearer place goes first, whoever set it. The administrator can lock
a setting, and users then follow the tenant.

Not settings, although other systems mix them in:

| Thing | Belongs to |
| --- | --- |
| Time zone | The office ([ADR 0014](decisions/0014-time-and-office-time-zone.md)). A second place would give two clocks |
| VAT percentage | Tax rates with dates, in master data. A setting may only name the tax code offered first |
| Decimals of an amount | The currency ([ADR 0020](decisions/0020-money-and-exchange-rates.md)) |
| Who may press a button | [Roles](roles-and-controls.md). A setting can hide a button, never give it |
| Which screens exist | [Package](three-levels.md) and [menu](menu-management.md) |
| Addresses and passwords of other systems | The connection of that system |

The **general level** a screen receives is therefore put together from three owners: facts of the office, settings of the tenant, and the
language and theme of the user. A screen need not know which is which.

## What a setting can change

Few kinds, each with one way to be applied. A screen gets the first three without code of its own.

| Kind | For each | Can be set | Applied by |
| --- | --- | --- | --- |
| **Field** | Field of a form | Required, hidden, read-only, value offered first, own label | `useAppForm`; the backend also checks required |
| **Column** | Column of a grid | Hidden, order, width, frozen, own label; for the grid: sort, rows on a page, row height | `CargoListGrid`, `CargoDataGrid` |
| **Action** | Button | Hidden, asks before, what follows after saving | The bar of buttons |
| **Popup** | Popup | Size, opens by itself, what its search starts with | `Dialog`, `Sheet` |
| **Value** | Anything a module declares | A yes or no, a number, one of a list, a text | The module's code, by `useSetting` |
| ~~Rule~~ | A calculation or a refusal | Not a setting of the company any more: a [logic option](decisions/0036-logic-options.md), set by the system administrator | The backend only |

Limits that keep it honest:

- A field that the product requires stays required and visible. A tenant can ask for more, never for less.
- A hidden field with a value offered first is still sent, and the history shows it.
- What changes a calculation is a [logic option](decisions/0036-logic-options.md), and is stored with the record it was used for, so an old invoice is not calculated again in a new way.

## Declaring

One file for each module, beside its access rules. The backend checks values against it, and the types of the frontend are made from it.

```yaml
# app-be/modules/accounting/src/main/resources/settings/accounting.yml   (example, this module does not exist)
blocks:
  money:
    first-currency: { type: currency, default: null }
places:
  ACC_OPR_INV:
    uses: [list, money]
    fields: { dueDate: {}, remark: {}, customer: { required: true } }
    columns: { number: { fixed: true }, customer: {}, total: {} }
    actions: [confirm, print]
    popups: [charge-picker]
    values:
      warn-duplicate-number: { type: boolean, default: true }
```

- Names and an explanation of each stand in `messages/en` and `messages/vi`. Without them the check fails.
- The check also fails when a declared setting is read nowhere, or a field in the file is not on the screen.
- Removing one needs a migration that deletes its values. A value that no longer fits is ignored with a warning in the log, never an error.

## Storing

One table in the tenant's database, `platform.setting_value`. Only differences are stored.

| Column | Is |
| --- | --- |
| `place` | `GENERAL`, `block:money`, `ACC_OPR_INV`, `popup:charge-picker`, `ACC_OPR_INV/popup:charge-picker` |
| `name` | `first-currency`, `field.dueDate.required`, `columns` |
| `login_id` | Empty for the tenant, else the user it belongs to |
| `value` | `jsonb`, checked against the declaration |
| `locked` | Users follow the tenant |

`place`, `name` and `login_id` are unique together, with `NULLS NOT DISTINCT` because the last can be empty. Each change is in the [history](history.md). The configuration file of the business
document is written from this table when it is asked for, and backed up weekly and monthly ([design](settings-file.md)).

### What users set for the whole application

Asked for by the owner on 2026-12-25: kept in the database for each account, in one table, system administrators too.

| Name | Value | More |
| --- | --- | --- |
| `shortcuts` | The keys that differ from the product | [Shortcuts of a user](shortcuts-of-users.md) |
| `animations` | `false` when the user switched them off. Without a row they are on | [Frontend](frontend-structure.md#animations) |

For a company's user they are rows of `setting_value` at `GENERAL`, for a system administrator rows of `catalog.system_setting`. These are two tables because
the accounts are in two databases. Both come with the context, so nothing is drawn first in another way. Language and theme stay in a cookie: the pages before signing in need them.

## Loading, when a screen opens

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    U->>F: opens ACC_OPR_INV
    F->>B: GET /api/settings/ACC_OPR_INV
    B-->>F: one finished answer for the screen and its popups, with a version
    F->>U: draws the screen once, already right
```

- **One call for a screen**, together with its data, on the server for the first page. A popup opens without another call.
- **The backend resolves the levels**, once and in one class. The browser gets results, not levels.
- The answer is kept in the cache under the version of the settings. `GET /api/context` names the present version, so a change is seen at the
  next opening or refresh, and nothing is asked again when nothing changed.
- **An open form keeps the settings it started with.** A field must not become required while somebody types. The backend checks with the
  settings of the moment of saving and names the field when they differ.
- When the call fails the screen opens with the values last known, or the defaults, and says so. The backend still applies its rules.

In a component:

```tsx
const { value } = useSetting('warn-duplicate-number');     // of the place this component stands in
```

The place comes from the tab and the popup, as with [shortcuts](shortcuts.md). Nobody passes the code of a screen along.

## Setting

### General and blocks: one screen, `ADM_SYS_OPT`

A list by subject with a search, the kind of input fitting the type, an explanation, the default, and "back to the default". Below each
option stand the screens that share it, and there one of them can differ.

This design first called the screen `ADM_CFG_GEN`. The list of all screens, written on the same day, already had "Options" as `ADM_SYS_OPT`,
so that one is used and there are not two.

### Forms, grids and buttons: on the screen itself

A form to configure each form would be a second application. Instead the administrator opens the real screen and chooses **Set up this
screen**. It is drawn as always, from the same code:

```text
+--------------------------------------------+----------------------+
| Invoice                    [Print][Confirm]| Field: Due date      |
|  Customer *  [            ]                |  [x] Required        |
|  Due date    [            ]  <- chosen     |  [ ] Hidden          |
|  +-----------+----------+--------+         |  Label [           ] |
|  | Number    | Customer | Total  |         |  From: this screen   |
|  +-----------+----------+--------+         |  [Back to block]     |
+--------------------------------------------+----------------------+
```

- A click on a field, a column or a button shows what can be set. Columns are moved and widened in the grid, as a user does it.
- **Every value says where it comes from**: default, general, block with the number of screens, this screen. That is also the answer to
  "why is it so here", which takes the longest in other systems.
- Nothing is saved in this mode but settings; the data shown is an example. **Try** shows the screen as a chosen role sees it.
- A popup is set up the same way: open it in this mode, and choose "here only" or "wherever it opens".

A user changes only taste, directly in the grid. "Back to the company's" undoes it.

## Rejected alternatives

- **A flat list of codes with text values.** That is what is described at the top.
- **A free choice of levels and their order.** Every value then has another rule, and nobody can say what counts.
- **Copying the settings of one screen to another.** They drift apart from the next day. A block stays one.
- **A page drawn by the tenant from nothing, with its own fields.** A product of its own, and each upgrade would break pages.
- **Formulas or scripts as values.** They cannot be checked, and they run inside our application.
- **Resolving in the browser.** The backend must know the same result for its checks, so the rule would exist twice.

## Risks

- **Too many settings.** Each doubles the ways a screen can look, and nobody tests all. A new one needs a real tenant who asked. Tests cover
  the defaults, each kind once, and each rule.
- **A field required by the tenant stops an import or EDI.** Such a call names its own place, `EDI`, and follows only the rules.
- **A label of the tenant** no longer matches our help. The original name stays visible on hover.
- **The setup mode** is the largest part. The first version can do without it: columns first, set in the grid itself.

## Tasks, in this order

- [x] 1. Declaration, table, resolving with tests of each level, `GET /api/settings/{place}`
- [x] 2. Columns of a user: order, width, hidden. Useful at once, and proves the way from table to grid. On the list of trade partners
- [x] 3. `ADM_SYS_OPT` with the values of a company for blocks and for one screen. The first is `page-size`, for all five lists
- [x] 4. Fields: required, hidden, offered first; the backend checks required. On partners and locations, set in `ADM_SYS_OPT` until task 6
- [ ] 5. Popups and buttons
- [x] 6. [Set up this screen](screen-setup.md), on partners and locations
- 7\. Rules with a date: dropped on 2026-12-28 for [logic options](decisions/0036-logic-options.md)

## How a value of the company is applied

- **The backend applies what it can.** A list asked for without `size` has the rows of the company, so a change counts from the next request
  and no screen has to know the option. A module asks `CompanySettings` in `common`, because modules do not depend on each other.
- **A block is the general level of its options.** Every option so far is in one block, so no call sets a value at `GENERAL`.
- **Who saves last wins.** An option is one value that stands on the page, and the history keeps both. There is no `version` to send.
- Names and explanations stand in `messages/{language}` of the backend, under `setting.`, beside the declaration they belong to.
- A test fails for an option without a name, and for one that no code reads.

## How a field is set (task 4)

```yaml
fields: { taxId: { optional: true }, country: { offers: country } }
```

| Declared | Setting | Values |
| --- | --- | --- |
| `optional`: the product does not require it | `field.taxId.use` | `optional` (default), `required`, `hidden` |
| `offers`: a kind of value | `field.country.initial` | A country or a time zone, or empty for none |

- **One setting for required and hidden,** not two as first drafted: together they would make a form that nobody can save.
- **Required is checked in `RecordGate`,** after the rules of the system administrator filled in. So it needs a record that declares its `RecordFields`. It counts at
  every save, also of an older record. Users and offices are saved that way and declare none ([Logic](logic.md#not-in-this-version)), so nothing of theirs can be required.
- **The form asks for a required field before it sends anything,** as for those of the product. So a rule that fills in helps only calls that do not come from the form.
- **Hidden is only about the form and the details.** What a record holds is kept. The column of the list stays; each user hides it there.
- **Offered first is only for a new record,** and only the form applies it.
- The details ask for the settings with each record. A form asks each time it opens, and keeps them while it is open. This replaces the version in `GET /api/context`, which was
  planned for it: one small call, and nothing to compare.
- A popup does not take over the fields of the screen that opened it, because its form is another one.

## What tasks 1 to 4 left for later

| Not built | Comes with |
| --- | --- |
| Columns of the company, and locking them | Built, with [setting up a screen](screen-setup.md) |
| Rows on a page kept for each user. A user chooses them below the list, but that is only in the address (`size`) and lasts as long as the tab; a list opened anew has the company's | When somebody asks |
| Own labels | Built, with [setting up a screen](screen-setup.md) |
| Read-only fields | When somebody asks |
| The search on the screen of options, and inputs for a number and a text | The first options that need them |
| `actions` in the declaration, and frozen columns | Tasks 5 and 6 |
| The configuration file and its backups | Built, by [a design of its own](settings-file.md) |

## Answered by the owner on 2026-12-24

1. A user has values of their own only for taste, such as columns.
2. There is no level of an office between tenant and user for now.
3. A tenant may change the labels of fields and columns, in both languages, with our name on hover.
4. The first screen is the list of trade partners, with task 2.
