# 0013. Addresses name the account, the language, the tab and the search

- **Date:** 2026-12-23
- **Status:** Accepted by the owner on 2026-12-24. Point 2 was changed by [0032](0032-the-url-of-a-program.md): the address shows a url instead of the code

## Context

The owner asked for addresses in the style of Gmail: `/u/{n}/{lang}/{tab}`, with the search after it, so that a user can
edit it. Before this, an address was `/u/{n}/partners/5`, the language was only in a cookie, and what a list was showing was
lost on a reload. The form was also written down in seven files.

## Decision

1. An address is `/u/{n}/{lang}/{tab}?{search}`, for example `/u/0/vi/MDM_CMP_PTN?q=blue&page=2`. Home is `/u/0/vi`.
2. `{tab}` is the program's code, then `_` and the record's id or `new`. The owner agreed to this form on 2026-12-23. Two
   functions build and read it, so it can change without touching a screen.
3. `{tab}` says which tab it is, and `i` in the search which copy of it: `MDM_CMP_PTN_new?i=2` is a second new record, `MDM_CMP_PTN?i=2` the list
   opened a second time (asked for by the owner on 2026-12-24; before, only new records had it). Nothing else in the search opens another tab.
4. The language in the address wins. The cookie holds the last choice, for the sign-in page and for addresses without one.
5. An incomplete address is redirected to the complete one, and keeps its search.
6. One file, `src/common/navigation/address.ts`, knows the form. The proxy, the server and the browser use it.

The details are in [Frontend](../frontend.md#addresses).

## Rejected alternatives

- **Language only in the cookie**, as before. A link then opens in the reader's language, not the sender's, and the owner
  asked for it in the address.
- **`/partners/5`, a path chosen for each screen.** Nicer to read, but it is a second name for each program, kept in the
  database and in the frontend, and the two can differ.
- **The search as part of the tab's identity.** Each search would open a tab, and the limit is soon reached.
- **The search only in memory.** Simpler, but a reload loses it and it cannot be bookmarked or sent.
- **Pages from 0 in the address, as in the API.** No conversion, but a user who edits the address expects page 1 to be first.
- **The routing of next-intl.** It expects the language first in the path; here the account comes first, because the access
  cookie is bound to `/u/{n}`.

## Consequences

- A program's code is now public and permanent: changing it breaks bookmarks. It must not end in `_new` or in `_` and a number.
- `platform.program.path` is no longer used by the frontend. It is still in the database and in the answer of the API.
- What a user searches for is in the address, so it is also in the browser's history and may be in the log of a web server.
- Changing the language loads the page again: open tabs stay, unsaved text does not.
- Addresses of the old form answer 404. The product is not released.
