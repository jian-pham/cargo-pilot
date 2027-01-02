# Cargo Pilot

The rules for every AI tool. This file is the only copy: `CLAUDE.md` points here, and Codex,
Cursor and Copilot read it by themselves. Change a rule here only.

One git repository (ADR 0001). Read `README.md` for the layout and `app-document/README.md` for the stages, commands
and state of each feature.

- **Skeleton stage.** Say plainly what is not built. Business rules in `app-document/01-business/scope.md` are proposals.
- **Documents before code.** A feature needs its file in `01-business/`, then in `02-design/`, each `Status: Approved`; follow
  `app-document/03-development/README.md`. Only the owner approves: never set that status, or answer an open question, yourself.
- A test that proves a criterion carries its number (`AC-1`). Keep the feature table in `app-document/README.md` current.
- Company code (caris, opus) lives in `D:\Projects\caris`. Never copy it here.
- Every success body is an `Envelope`, every refusal a `Problem`; never another shape.
- Backend is a modular monolith (ADR 0005). A module lives in `app-be/modules/`, owns a schema of its own name, and reaches
  another only through its `api` package. No SQL or foreign key crosses schemas. `common` holds no business rule.
- Every backend module has the packages in `app-document/02-design/backend.md` and no others. A service is an interface with a
  `ServiceImpl`; JPA first; MapStruct; enums and constants before literals.
- Ports and adapters (ADR 0037): `domain` and `application` never know an adapter or its technology. A service asks a `{Record}Store` in `application.port.out`; the repository in `adapter.out.persistence` implements it and is not public.
- A business record is created, updated and deleted only through `RecordGate` (ADR 0035, 0039), with a `{Record}Save` in `application.service`: fill in, check, write, after. Never `repository.save` in a new service, and never a wish of one
  customer as an `if`. Older services are listed in `ModuleBoundariesTest` until they are moved. An action such as confirm or cancel is a `RecordAction`, run with `gate.run`.
  Logic that only one method of a service needs is added there, `gate.with(steps).before(…).check(…).after(…).create(…)` (ADR 0042); what every save of the record needs stays in its `{Record}Save`.
  Lines in a table of their own, such as containers, go through `RecordLines.merge` (ADR 0043): the screen sends the id of each line back, and an action that changes a line calls `touch()`.
- A choice of how the system calculates for one company is a `LogicOption` in the module that uses it (ADR 0036). Exactly one class reads it: its `OptStep`, or a class marked `@OptionLogic` when several records need it.
  That class takes facts and gives an answer; it knows no record and no save. Never `if` on a company; a case such as one currency is `when` of the step, and asks the record for a fact.
- Calls go one way (ADR 0039): service of a record, `RecordGate` and the steps, logic of an option, data. Never back, and never from the logic of one option to another.
- An option that calculates an amount is kept by the record; one that only allows or refuses is made `.asOfToday()`. `RecordGate` fills in the kept choices of a new record.
- An option may also act on screens, after a save (ADR 0038) and on what is read (`ViewStep`, shown with `gate.view`): one step in the backend for each kind of record, and its lines in the sheet `opts.ts` of the frontend module. A screen never asks for an option.
- The screen of one record that options change stands in a `ScreenGate` (ADR 0040, point 7), described by `screenGate({…})` in its `gate.ts`: without the settings there is no form. What can be said in data is in `opts.ts`,
  what depends on other values is a `screenStep` in `steps/`, one file for each option, which takes values and gives back values. The older screens (orders, partners, locations) are moved only when the owner asks.
- A new API: a line in `access-rules/<module>.yml` and a row in `app-document/02-design/api.md`. A new error code: an enum constant
  and its text in `messages/en` and `messages/vi`.
- A `POST` that creates or saves has `@Once`, and its hook calls `api.create` with `useSaveKey()`, or `useTableSaveKey()` for a table (ADR 0023).
- A new module: the directory, `settings.gradle`, `app/build.gradle`, its name in `spring-devtools.properties` of `app`, a `ModuleSchema` bean, and the table `idempotency_key`. `catalog` has none: its schema is in the catalog database only.
- Frontend code sits in `src/modules/` under the backend's module names. `src/common` imports no module; `src/shell` joins them.
- An address is `/u/{n}/{lang}/{url}?{search}` (decision 0013). The url of a program is data of the catalog, its code only an internal id (ADR 0032).
  Only `src/common/navigation/address.ts` knows that form. Inside the
  frontend a target is `{tab}?{search}`, built with `tabName` and opened with `AppLink` or `useNavigate`.
- A button besides New, Edit, Save, Discard, Cancel and Delete is data (ADR 0034): never draw it by hand. The page declares its function in `page-buttons/<module>.yml` and passes `buttons`
  to `PageButtons` (list, panel) and `useRowButtons` (menu of a row). Steps: "Add a function for buttons" in `app-document/02-design/backend.md`.
- A new screen: a row in `platform.program` with its `menu_group` (migration), an `index.ts` in the folder of the page, one line with the code of the program and its page in
  `src/shell/pages.ts`, and a `url` of the program in `catalog.program` (migration, ADR 0032). A program whose code is not in `pages.ts` answers 404 (ADR 0033).
  A system administrator can change every code: `alias` is then what is shown (`shownCode`), and `code` stays what everything inside uses.
  Then `node scripts/page-ids.mjs` in `app-fe`. Companies see the screen only once the standard menu shows it: a row in `menu_setting` of the catalog.
- A component reaches the backend only through a hook in its feature's `hooks.ts` (TanStack Query over `api`, which is axios).
  `queries.ts` holds the query definitions; the server prefetches with them, so it never imports the browser client.
- Every table is gridnova (ADR 0012): `CargoListGrid` for a list, `CargoDataGrid` for editing, `cargoColumns` for the usual columns. Never a raw or shadcn table.
- Where the table shows every field that can be changed, it is edited **cell by cell like a spreadsheet and saved as a whole** (ADR 0030): `useTableEditing`, given to
  `CargoListGrid` as `table` and to `TableButtons`, `edit` on its columns, and `POST /{records}/changes` in the backend, all or nothing. Customers of `/system` are the example, the menu that of a tree.
  Never editors in a whole row, never a call for each cell or row. The editors are gridnova's, never inputs of our own in a cell.
  A switch in a cell waits for Save too. The order of a tree is saved at once, and rests while something waits. Actions such as suspend keep a call of their own.
  Any other opens beside its list with `ListWithPanel` and `RecordPanel`, to read first; only a large one, such as roles, has a tab of its own.
  A record is opened only from the menu of a right click on its row (`actions` of the list, `useRecordActions`). A double click never opens one: it edits the cell, or folds a heading of a tree. One click only chooses.
  Every save asks first, by itself: a screen gives at most another message, with `confirm` of `form.Frame` or `question` of `useTableEditing`, never a dialog of its own.
  New, Edit, Save, Discard, Cancel and Delete stand above the table, in the line of the search box, or in the panel, never in a cell. Only Delete stands in the menu of a row too: it marks the row (`canDelete` of `useTableEditing`), and Save deletes it.
  That menu has "Detail" first, and nothing that the record itself offers.
- System administrators have `/system` in the same frontend: `app/system` and `src/system`, which imports only `src/common` (ADR 0024).
  An address is `/system/{lang}/{page}`; inside, a target is `{page}?{search}`, opened with `AppLink` or `useNavigate`, and it opens in
  a tab as on the tenants' site. A new page is an entry in `src/system/shell/pages.ts`.
- **Both sites, in the same task.** A change to how the tenants' site looks or behaves (menu, header, tables, forms, record panel, sign-in, error
  pages, shortcuts) is also made in `/system`, and the reverse, without being asked. What both need goes in `src/common`, not in two copies.
  Test both. Skip a site only when the change has no meaning there, or the owner named one site, and say so with the reason in the report.
- **Every screen is responsive**, on both sites, down to 390 px: half of a window and a phone. Only tables and strips of tabs scroll sideways. Ask how wide the place is (`@md:`), not the window (`md:`);
  see "Narrow windows" in `app-document/02-design/frontend.md`. A new screen gets a line in `narrow.spec.ts` of its site.
- User-visible strings go in `messages/en/<namespace>.json`, one file per module or screen, with the same file and keys in
  `messages/vi/`. Words shared by screens go in `common.json`. Screen names come from the backend.
- Never edit an applied migration; add one.
- The pre-commit hook runs `scripts/check.sh`; never bypass it. Run E2E yourself for a user-visible change.
- While you work, run only what the change can break: `./gradlew :app:test --tests '*DemoBlTest'`, `pnpm exec eslint <files>`, `pnpm run types`, `pnpm exec playwright test demo-bl`.
  Leave the whole of `check.sh` to the hook, once, at the commit; run all of E2E once, when the work is finished. Of several agents, only the last one runs a whole suite.
- Never credit an AI in a commit or PR: no co-author, "Generated with" line or session link. The owner is the only author.
- Commit each finished task. Report what ran and its result, and what was not checked.

## Language

Code, comments, file names, logs, commits and documents are in **English**. Vietnamese appears only in `messages/vi/`, in
the `names` column of the menu tables and of `program` (ADR 0028), and in conversation with the owner.

## Commits

- Conventional Commits: `type(scope): subject`. Imperative, no capital, no full stop, 72 characters or less.
- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`, `revert`.
- The body says why, what was rejected, and what was verified. Lines of 72 characters. `Refs: ADR 0005` when one applies.
- One subject per commit. Never `--no-verify`. Force push only when the owner asks for it.
