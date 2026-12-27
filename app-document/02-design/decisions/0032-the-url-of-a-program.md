# 0032. The address shows the url of a program, not its code

- **Status:** Accepted, 2026-12-27. Decided by the owner.
- Changes point 2 of [0013](0013-addresses.md): `{tab}` with the code is now only the name inside the application.

## Context

An address had the code of the program, `/u/0/en/MDM_CMP_PTN`. So the code was public and could not change, while rights, packages and the database of every company
also know the program by it. The owner sees the code as an internal id, and wants another name to lead users to a page.

## Decision

1. `catalog.program` has a `url`, such as `partners`. The address is `/u/0/en/partners`, a record `/u/0/en/roles/5`, a new one `/u/0/en/roles/new`.
2. It is set on the screen Programs, for added programs and those of the product. No two programs have the same.
3. A url is words in small letters, digits and `-`, with `/` between them. The last word is no number and not `new`, which name records.
4. A program without a url keeps its code in the address. An address with the code still opens, and leads to the one with the url.
5. Inside the frontend a target still has the code. Only `address.ts` turns one into the other, with the programs that `GET /api/context` gives.

## Rejected alternatives

- **Changing the codes of the product** ([0033](0033-the-page-is-found-by-the-code.md) now shows another code instead). They stand in every company's database, in the access rules and in migrations, and nobody but the administrator would see the change.
- **Urls inside the frontend too.** Every screen names the ones it leads to, and would break when somebody changes a url.
- **A url for each company.** A link in a manual or from our support would then be right in one company only.
- **Keeping old urls, to lead them on.** It needs a table of its own, and an old url could not be given to another program. It can be added later.

## Consequences

- After a change of a url, bookmarks and links with the old one answer 404. A page that is open goes on, and gets the new address.
- A url that the user has no right to answers 404 and not 403: the browser only knows the programs of this user. An address with a code still answers 403.
- A release that brings a program takes over the url that the administrator had typed, and gets none when another program has it.
