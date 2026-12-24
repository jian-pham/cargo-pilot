# 0029. The backend's configuration has the list of languages

- **Date:** 2026-12-24
- **Status:** Accepted by the owner on 2026-12-24, who decided that the list is kept in the backend and that the frontend asks for it.
  Built.

## Context

Which languages there are stood in seven places: an enum and four patterns of the backend, two checks in the databases, the texts of
the gateway, and a list in the frontend. Names of the menu took any two letters ([0028](0028-names-by-language.md)), so a name could
be written that nobody could read on any page.

## Decision

1. **One list**, `cargopilot.languages` in `application.yml` of the backend: the code of each, its name in the language itself, and
   which one is the default. It is English and Vietnamese, English first.
2. **No start without texts.** A listed language needs `messages/{code}` with the same keys as the default; otherwise the backend stops
   at the start and says which one is missing.
3. **One check for every record**, `@SupportedLanguage` for the language of a user and of a company, `Names.checked` for `names`. A
   language that is not on the list is refused at its field. This changes point 3 of [0028](0028-names-by-language.md), by which any
   language could be written before the interface had it.
4. **A name that is stored stays.** One in a language that is not on the list, written earlier or before the language was taken off, is
   neither lost nor refused when its entry is saved. It cannot be changed, and goes only with the entry or when the entry is reset.
5. **The databases do not know the list.** Their two checks are dropped, so a new language needs no migration.
6. **`GET /api/languages`** gives the list to both sites, without signing in, because the sign-in page offers the choice too. It
   answers the same to everybody and holds nothing else.
7. **The frontend keeps its own codes** for reading an address and for its message files, which it needs before any call. The check of
   the hook compares them, and the message files of both sides, with the list of the backend.

## Rejected alternatives

- **A table with a screen.** A language needs texts in the code, so an administrator cannot add one alone.
- **The list only in the frontend.** The backend checks what is stored, and other callers have no frontend.
- **An enum.** Adding a language would then be a change of code, and a test could not have a third one.
- **Refusing or deleting stored names of other languages.** A save of something else would fail, or lose what somebody wrote.

## Consequences

- A new language is texts and a line of configuration: [steps](../backend.md#add-a-language).
- A user or company whose language is taken off the list reads English, and must get another one at the next change of that record.
- After `catalog/V19` and `platform/V21` only the backend stops a wrong language.
