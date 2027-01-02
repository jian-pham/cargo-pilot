# Frontend: failures, logs and reports

- **Status:** Approved by the owner on 2026-12-24. All five tasks are built, on both sites. See "Failures" in Storybook, port 6008.
  What is left out is under "Limits".

How an answer of the backend becomes a text is in [Frontend](frontend.md#failures). This file is where the text is shown, what
happens when our own code fails, and how we hear of it.

## Which failure gets a page

| What happened | Reading (GET) | Writing (POST, PUT) |
| --- | --- | --- |
| 400 | Page "something went wrong" | On the form, beside the fields |
| 401, after renewing failed | Sign-in page, and back afterwards. With something typed: the password on top of the page | The same |
| 403 | Page "no access" | Message on the form |
| 404 | Page "does not exist" | Message on the form: somebody removed it |
| 409 | | Message on the form. For `staleVersion`, with a button to load the new version |
| 413, 415 | | Message on the form |
| 500, 502 | Page "something went wrong", with "Try again" and the trace id | Message on the form, with the trace id |
| 503 | Page "not available now", with "Try again" | Message on the form |
| No answer | Page "no connection", with "Try again" | Message on the form. Never sent again by itself |

- A page is **inside its tab**. The menu and the other tabs keep working, and what was typed there stays.
- A failed write never replaces the form: the user would lose what they typed.
- When a list that is already shown cannot be refreshed, the old rows stay and a message says so.

## What such a page looks like

The owner asked on 2026-12-24 for an icon and the status on each. `common/components` draws them; a screen chooses none
of this itself: `ReadFailure` for a list or a screen, `RecordFailure` for a record, `SaveFailure` for a refused save.

| Status | Icon | Where |
| --- | --- | --- |
| 401 | Warning | At the top of the sign-in page, only when this browser has accounts. Signing in leads back to the screen |
| 403 | Warning | `StatePage`: ask the administrator of the company |
| 409 | Warning | `SaveFailure`, one line at the form. For `staleVersion` "Load the new version", which asks first because typed text goes. For `settingsChanged` and `settingsMissing` "Load the new settings": what was typed stays |
| 404, and every other status | Error | `StatePage` after reading, one line at the form after a save, both with the trace id of a 5xx |
| None: no answer | Error | The same, without a status |
| None: a screen that is not built | A hammer, in grey | `StatePage` in its tab. Nothing went wrong, so there is no status |

- A warning is what the user can solve, alone or with an administrator. `toneOf` in `common/api/failure.ts` is the only place that decides.
- Each page says what happened and what to do, and has a way home. The words are in `messages`, those of a refused save come from the backend.
- A screen the user may not open gets the page without a tab. When the right is taken away while the tab is open, the page is in the tab.
- Each one is a story in the group "Failures" of the Storybook of the screens.

**A session that ends while something is typed** (built on 2026-12-28, both sites): `SessionEnded` asks for the password on top of the page, and the call that was refused is sent again.

- Only when something is not saved. Otherwise the sign-in page comes as before.
- Only the same user can sign in there, because the page shows what they may see. "Leave without saving" leads to the sign-in page.
- It hides the page, and Escape does not close it: nobody is signed in.
- What is typed stays in the memory of the page. Closing or reloading it still loses it, after the question of the browser.

## When our own code fails

| Where | Caught by | The user sees |
| --- | --- | --- |
| In a tab | A boundary around each tab | The page inside that tab, with "Open again" |
| In the frame | `app/error.tsx` | A page with "Reload" |
| In the root layout | `app/global-error.tsx` | A plain page, both languages, no dependence on anything else |
| In an event or a forgotten promise | `window` listeners | A short message. The screen stays |
| On the Next server | `onRequestError` in `instrumentation.ts` | One of the pages above |

All of them call one function, `reportError()` of `common/failures`, but for the Next server, which writes its line itself.
"Open again" also drops what the crashed screen had loaded: drawn from the same data, it would crash again.

## What reaches our server

A browser's error is sent to the Next server, which writes it to its log. The backend is not used: it may be what is down.

| Sent | Never sent |
| --- | --- |
| Message, stack, screen, address without the search, version of the application | What was typed, the search text, request and answer bodies |
| Company and login id | Passwords, tokens, cookies |
| Trace id of the last refused call | |
| The last 20 actions: screen opened, tab closed, `action-submit` pressed, call with its path and status | The text on the button's record, such as a customer's name |

- At most 10 reports a minute from one browser and 16 KB each; the same error once a minute. The address is open to anybody, so
  the server checks size, shape and rate, and removes line breaks before logging.
- The address is `POST /api/web-errors` of the Next server, not of the backend, so it is not in [API](api.md). It takes a page of the same origin
  only (403), JSON (415), 16 KB counted while reading, within 5 s (413), and the exact shape (400). Over the limit it answers 429, else 204.
- Several browsers stand behind one network address, so each sends a random number of its own, which is counted and never logged. All together
  may send 200 a minute to one process.
- **What is ours passes, the rest becomes `*` or `(left out)`** (`common/failures/clean.ts`). Nobody can tell a typed text from ours by looking
  for it, so a message must begin like a known one of the browser or of React, a path is made of known words, and a stack keeps only file, line and
  column. The browser cleans, and the server cleans again. A new word in an address of the API is added there; until then it is `*`.
- Only these last actions live in the browser's memory. What users did for good is the [history](history.md), a different thing.

## Logs of the Next server

One JSON object per line, with the names of the backend's log ([ADR 0017](decisions/0017-logging.md)): time, level, service `web`, trace
id, tenant, user. One line for each forwarded `/api` call that failed or took more than 1 s, each error while rendering, and
each report. The trace id joins it to the backend's lines.

A line of a report has the logger `browser`, level WARN and `claimed: true`: the company, the user and the trace id in it are what a browser
says, and anybody can say it. The user stands on a line of a forwarded call only when the backend had checked the token. The lines that Next
prints when it starts are plain text. `APP_VERSION` at the build (an argument of the `Dockerfile`) says which build a line is about.

### Limits

- An error with a message that is not known is sent as `(left out)`. Its place in the stack finds it, in a build of the same version.
- Whoever sends other numbers each time can fill the 200 a minute, and real reports are dropped meanwhile. Whoever keeps
  20 slow calls open does the same, since no more are read at once, each for at most 5 s. The log says either once a minute.
- Reports are counted in memory, so a restart and a second process count for themselves.

GlitchTip or Sentry, which group equal errors and send alerts, can take these reports later. **Recommended: not before there is
a server to run it on.**

## Proof

- **AC-1** Given two open tabs, when one crashes, then the other keeps its unsaved text.
- **AC-2** Given a backend that is stopped, when a list is opened, then the tab shows the page with "Try again", and it works after
  the backend is back.
- **AC-3** Given a save refused with 500, then everything typed is still in the form.
- **AC-4** Given a crash after typing a password, then neither the report nor the log holds it.
- **AC-5** Given a crash, then the server's log has one line with the screen, the last actions and the trace id.

## Tasks

- [x] 1. The page component and the boundary around a tab (AC-1, AC-2)
- [x] 2. `app/error.tsx`, `app/global-error.tsx`, `not-found.tsx`
- [x] 3. Messages of failed writes on the form, with "load the new version" (AC-3).
- [x] 4. Log of the Next server and `instrumentation.ts`
- [x] 5. `reportError()`, the last actions and the address that receives them (AC-4, AC-5)
