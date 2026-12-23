# Frontend

- **Status:** Draft, waiting for the owner

What `src/common` gives every module, and how a feature calls the backend. Reasons are in the [decisions](decisions/).
The backend's side is in [Architecture](architecture.md). States: **Built**, **Planned**.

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

## Components

shadcn/ui on Base UI ([ADR 0011](decisions/0011-frontend-calls-and-components.md)), in `src/common/ui`. **Planned**: today
there are only our own `Button`, `Field` and `LocaleSwitch`.

| Order | Component | Needed by |
| --- | --- | --- |
| 1 | The base, then `Button` and `Field` moved onto it | Everything |
| 2 | Menu | The account menu |
| 3 | Dialog, select, combobox, date picker | Shipment |

The grid for freight is still open.

## Known defects

- After an unknown path, the menu stays stuck on the "does not exist" text.
- After a `staleVersion` refusal, reopening the record still cannot be saved until the page is reloaded.
- Closing a tab or reloading loses unsaved text without a warning.
