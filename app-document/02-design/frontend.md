# Frontend

- **Status:** Draft, waiting for the owner

What `src/common` gives every module, and how a feature calls the backend. Reasons are in the [decisions](decisions/).
The backend's side is in [Architecture](architecture.md). States: **Built**, **Planned**.
More: [structure, tabs and tests](frontend-structure.md), [failures, logs and reports](frontend-errors.md),
[screens for administration](administration-screens.md), [history](history.md).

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
| `hooks.ts` | The only thing components call: `usePartnerList`, `usePartner`, `useSavePartner` |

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
| Following one request | `X-Trace-Id` | Forwarded to the browser, not shown to the user | Built |
| Types generated from OpenAPI | Planned | Planned | Planned |

## Failures

`useErrorText()` is the only place that turns a failure into text.

| Answer | What the user gets |
| --- | --- |
| 401 | The token is renewed once and the call repeated. If that fails, the sign-in page |
| `code` with a translation in `errors` | That text |
| Any other `code` | The text of `errors.unknown` |
| `fields[].code`, such as `NotBlank`, `Size`, `Email`, `Pattern` | The text in `fieldErrors`, beside the field |
| No answer | A read is tried twice more, then `errors.unknown`. A write is not repeated |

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

**On a branch**, not merged. One typeface, **Inter**, for English and Vietnamese. It is made for small text on screens and has digits of one width. It is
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

**Planned**, asked for by the owner on 2026-12-23. Today: `/u/{n}/partners/5`, with the language in a cookie.

```text
/u/{n}/{lang}/{tab}?{search}

/u/0/vi/PARTNER_5
/u/0/vi/PARTNER?q=blue&page=2
```

| Part | Meaning |
| --- | --- |
| `{n}` | The account in this browser, as Gmail does |
| `{lang}` | `en` or `vi` |
| `{tab}` | The program's code, then `_` and the record's id. The code alone is the list; `_new` is a new record |
| `{search}` | What a list is showing: `q`, `page`, and later its filters. A user can edit, bookmark and send it |

A tab is known by `{tab}` only. Changing the language or the search keeps the same tab open; each tab remembers its own search.
Pages count from 1 in the address and from 0 in the API. An invalid value is ignored, never an error. The access cookie is bound to `/u/{n}`
and is not affected. Open question: the owner has not yet confirmed the form of `{tab}`.

## Components

shadcn/ui on Base UI ([ADR 0011](decisions/0011-frontend-calls-and-components.md)), in `src/common/ui`. **Planned**: today
there are only our own `Button`, `Field` and `LocaleSwitch`.

| Order | Component | Needed by |
| --- | --- | --- |
| 1 | The base, then `Button` and `Field` moved onto it | Everything |
| 2 | Menu | The account menu |
| 3 | Dialog, select, combobox, date picker | Shipment |

Icons come from `lucide-react` only (on a branch, not merged). An icon that stands alone in a button needs an `aria-label` on the button; beside a text it
is decoration. Logos and drawings are in `src/common/art`.

The grid is proposed in [ADR 0012](decisions/0012-gridnova-data-grid.md), on a branch.

## Known defects

- After an unknown path, the menu stays stuck on the "does not exist" text.
- Closing a tab or reloading loses unsaved text without a warning.
