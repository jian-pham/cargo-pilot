# 0033. The page is found by the code, and every code can be changed

- **Status:** Accepted, 2026-12-27. Decided by the owner.
- Takes the place of [0031](0031-the-page-of-a-program-is-data.md), and of the rejection of changed product codes in [0032](0032-the-url-of-a-program.md).

## Context

For some hours a program had a `page`, first the folder of the page and then an id. The owner refused both: the program is known by its code already, so the frontend
should find the page by it. The owner also asked that the code of every program can be changed on the screen Programs, those of the product too.

The code of a product program stands in the database of every company, in packages, access rules, stored settings and later migrations. The application compares it at the start.

## Decision

1. `src/shell/pages.ts` says which page opens for which code. The column `page` is gone.
2. A program whose code is not there answers **404** to whoever opens it.
3. The code of every program can be changed on the screen Programs. What was typed is what everyone sees, what a program is searched by, and what its page is found by.
4. A program that was added is really renamed. One whose code the product knows keeps it inside, in `code`, and gets what was typed as its `alias`. No two programs show the same code.
5. The URL in the table is a link that opens the page on the tenants' site, in a new tab. It is marked when this version has no page for the code.

## Rejected alternatives

- **A page beside the code**, as in 0031. Two names for one thing.
- **Really renaming programs of the product.** Every company's database would have to change in one step, and the next migration would not find its program.
- **Refusing it**, as before. The owner wants to set it.

## Consequences

- Giving a program a code without a page takes its page away in every company at once, until the code is changed again. The change is in the log.
- An `alias` moves nothing: the place in the menu stays. A program that is really renamed goes to the group that its new code names, which must exist.
- Calls, the log and the database go on naming a program of the product by `code`, with `alias` beside it.
- The link needs a sign-in to a company, whose package has the program.
