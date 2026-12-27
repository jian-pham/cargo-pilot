# 0031. Which page a program opens is set in the database

- **Status:** Superseded by [0033](0033-the-page-is-found-by-the-code.md) on the same day, 2026-12-27. Decided by the owner.
- Takes the place of the owner's decision of 2026-12-24 that `src/shell/pages.ts` is the only place that says it.

## Context

The system administrator can add a program, but only a release could give it a page. The screen Programs showed the page and could not change it.

## Decision

1. `catalog.program` has a `page`, such as `modules/master/partner`. It is set on the screen Programs, for added programs and those of the product.
2. `src/shell/pages.ts` only declares the pages that there are, by that name. It names no program.
3. A program without a page, or with one that is not declared, answers **404** to whoever opens it. The page "This screen is not built yet" is gone.
4. The backend checks the form of the name only, because it does not know the pages of the frontend. The screen marks a name that this version does not have.

## Rejected alternatives

- **The index in the source says it**, as before. Each change needed a release.
- **Refusing a name that is not declared.** A page could then not be set before its version is deployed.
- **An address of any site.** It would lead users away.
- **The column `path` of `platform.program`.** It is in the database of every company, so a change would have to reach all of them. Nothing read it, and it is removed.

## Consequences

- A wrong page takes a screen away in every company at once, until it is corrected. The change is in the log.
- The server knows the page only after `GET /api/context`, so on the first load the data of the page is asked for after it, not beside it.
- A page gives no right. A program that opens the page of another one shows only what the user's own rights allow.
- A release that brings a program that was added before sets its own page.
