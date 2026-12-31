# Backend

- **Status:** Approved by the owner on 2026-12-24

The packages changed on 2026-12-29, when the owner asked for ports and adapters ([ADR 0037](decisions/0037-ports-and-adapters.md)).

Where things are in a module, and how to add to one. Reasons are in the [decisions](decisions/), mainly
[0037](decisions/0037-ports-and-adapters.md) and [0015](decisions/0015-backend-module-layout.md). The frontend's side is in [Frontend](frontend.md).

## A module

```text
modules/master/src/main/
  java/cargopilot/backend/master/
    api/                  what other modules may use: PartnerLookup, PartnerRef
    domain/
      model/              JPA entities, each extends BaseEntity, and enums and constants
      error/              the module's error codes
    application/
      port/in/            interfaces: what the module can do
      port/out/           interfaces: what it needs, such as LocationStore
      service/            the rules and the transactions
      dto/                request and response bodies, as records
      mapper/             MapStruct, between entity and DTO
    adapter/
      in/web/             HTTP only: paths and validation
      out/persistence/    Spring Data JPA, not public
    config/               beans and settings, among them the ModuleSchema
  resources/
    access-rules/master.yml             every API and who may call it
    settings/master.yml                 what can be set on its screens
    db/migration/master/                migrations
    messages/en/, messages/vi/          texts for users
```

```mermaid
flowchart LR
    web["adapter.in.web"] --> in["application.port.in"]
    service["application.service"] -. implements .-> in
    service --> out["application.port.out"]
    service --> model["domain.model"]
    persistence["adapter.out.persistence"] -. implements .-> out
    other[Another module] --> api
    service -. implements .-> api
```

- In a large module `dto` and `service` have a package for each topic, such as `service.tenant`.
- Another adapter is named after what it speaks to: `adapter.out.redis`, `adapter.in.startup`.
- A new repository: the port `{Record}Store` in `port.out` extends `RecordStore` with the questions of the application, and `{Record}Repository` extends `JpaRepository` and the port, with the queries.
- A file has one job. A class of more than about 200 lines, or a method that does not fit on a screen, is split by what its parts do.

`HexagonalTest` and `ModuleBoundariesTest` fail when a class is in another package, or when an arrow goes another way.

## What to use from `common`

| Need | Use | Not |
| --- | --- | --- |
| Success body | `Envelope.of(data)`, `Envelope.page(result)`, in the controller | An own wrapper |
| A list | `PageQuery` in, `query.toPageable(sort)` to the repository, `PageResult.of(query, page, mapper)` out | Offsets by hand |
| The rows of a list that a screen shows | `asked.orSize(() -> settings.pageSize("MDM_CMP_PTN"))` first, and `uses: [list]` for the screen in `settings/<module>.yml` | A number |
| What the company set | `CompanySettings`, by the code of the screen and the name of the [setting](settings.md) | A constant, or a query |
| Limits of a list | `PageLimits` | Numbers |
| A refusal | `Problem.of(MasterError.X, "detail for the log")`, `Problem.notFound`, `Problem.field` | `ResponseEntity` with a status |
| Saving a business record | `Saves`, with a `{Record}Save` of the module that says what is special: see below | `repository.save` in a service |
| Two people editing | `Saves` checks it. In a service that is not moved yet: `Problem.checkVersion(sent, stored)` | |
| Who is calling | `RequestContext` as a parameter: tenant, user, office, time zone, permissions, language. A system administrator has no tenant, office or permissions | Reading them from the body |
| A time in an answer | `UserTime` in the DTO, `TimeMapper` in the mapper's `uses` | Formatting a date |
| A time in a request | `Instant` in the DTO; it arrives as epoch milliseconds | Text |
| The history of a record | Nothing to record it: Hibernate reports each change of an entity. `History.changesOf` to show it | `@Modifying` or SQL by hand for business values: they leave no history |
| A secret, or a column only the machine reads | `@NotInHistory` on the field | |
| Text typed by a user | `TextCleaner` in the mapper's `uses` | `trim()` |

## Add an API

1. The method in the port and in its service. It is read-only unless it has `@Transactional`.
2. DTOs, the mapper, and the method of the controller. `@Once` on a `POST` that creates or saves, so that sending it twice makes one record ([ADR 0023](decisions/0023-saving-twice.md)).
   A new module has the table `idempotency_key` of `V4__idempotency_key.sql` in `master`.
3. A line in `access-rules/<module>.yml`. Without it the application does not start. For the users of a company it names the `program`
   the call belongs to, as the catalog lists it, or `none` when neither the package nor turning a program off may stop it.
   `action` when the history should not call it `SAVE`, or for a `GET` that prints or exports.
   A permission that is new is a row in `platform.program_control` first, with its names and its program, in a migration of `platform`,
   and the same row in `catalog.program_control`, in a migration of `catalog`. Without the second the application does not start.
   `ADMIN` has it at once; other roles get it from the administrator of each company.
4. A row in [API](api.md). Without it a test fails.
5. A text in `messages/en` and `messages/vi` for each new error code. Without it a test fails.

## Save a record

Every business record goes through `Saves` ([ADR 0035](decisions/0035-one-way-to-save.md)). `LocationSave` is the example.

1. A class `{Record}Save` in `application.service`, with `@Component`, that implements `SaveSteps`. A class and no `record`, because Spring makes a subclass of it.
2. `create` and `change` copy and fill in, and refuse nothing. `calculate` works out what follows from that, after the rules filled in; it leaves alone what is still wrong. `check` names **everything** that is wrong with `saving.wrong(field, code)`, and changes nothing.
3. `writeLines` for lines of its own. `after` tells others through the `Outbox`, or saves another record through the `api` of its module. It never changes the record again: that is refused.
4. `fields()` when the system administrator may set [rules](logic.md) for it: a `RecordFields` with the program, the request and every field that a rule can ask. Give the setter only for a field that a rule may fill in.
   Then the label of each field in `messages/*/system/programButtons.json`, which buttons use too.
5. The service calls `saves.create` or `saves.change` in a method with `@Transactional`. For the catalog that is `@Transactional(CatalogDatabase.TRANSACTIONS)`.
6. When `check` or `after` must know what was stored, `remember` answers it and `saving.stored(…)` reads it. By then the record has its new values, and a query for its kind finds them too.

**A whole table** ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)): `CustomerSave` is the example, `ChoiceSave` the one with deleting. The class implements `TableSteps`, the DTO of a changed or deleted row `StoredRow`,
and the service calls `saves.saveTable(steps, new TableChanges<>(added, changed, deleted))`. `checkTable` says what only the rows together show; `table.requireFree` finds a code that is taken or sent twice.
The names of the rows, unknown ones and old versions are the work of the frame.

## Add a function for buttons

A button of a screen calls a function that the page declares ([Buttons](buttons.md)). Needed are:

1. The call, with a permission of its own when it must be refused apart, by the steps above.
2. A line under `functions` of the page in `page-buttons/<module>.yml`: its name, the `rights` of its calls and its `places`. A page that is not there yet gets an entry with its places and fields.
3. When the page brings a button for it: a line under `buttons`, and a control `{thing}:{id}` in both databases, by migrations. Give it to the roles that could do it before.
4. In the frontend the code, in `functions` of `PageButtons` or `useRowButtons`, and its text in `messages/*/system/programButtons.json`.

`node scripts/spec-check.mjs` says what of the fourth is missing.

## Add a logic option

Only when no other home fits: the table in [ADR 0036](decisions/0036-logic-options.md#decision).

1. A constant in `domain.model.{Subject}Logic` of the module, by `LogicOption.choice` or `LogicOption.number`, and in the list of its `ModuleLogic` bean. The choices are an enum that names ways to work, never `YES` and `NO`.
2. **One** class in `application.service` for the decision, the only one that reads it, with `CompanyLogic.get`. Everything that needs the decision calls that class. A `switch` over the choices, without `default`.
3. The record stores the choice it was made with, and a change of the record uses that one.
4. Texts under `logic.{name}`, `logic.{name}.help` and `logic.{name}.{CHOICE}` in every language. The help says for which records it counts.
5. A test of each choice in that class.

**For a record that is saved through `Saves`** ([ADR 0038](decisions/0038-options-act-everywhere.md)) the class of 2 is an `OptStep` with `before`, `check` and `after` (and `checkDelete` and `afterDelete` for deleting), listed in `options()` of the `{Record}Save`, and the
record of 3 is `KeepsChoices`. What the option changes on the screens is in the sheet of the frontend module, `opts.ts`; one that changes nothing else is made `.onScreen()` and has no class. `.in("MX", …)` gives a country another default.
`PlaceStep` of the module `trial` is the example.

`LogicOptionsTest` fails when 2 or 4 is missing. Removing a choice needs a migration of `catalog.tenant.logic`.

## Add a module

The directory with the packages above, a line in `settings.gradle` and in `app/build.gradle`, and a `ModuleSchema` bean.
`catalog` has no such bean: its schema is in a database of its own.

## Add a language

The list is `cargopilot.languages` in `application.yml` ([ADR 0029](decisions/0029-languages-by-configuration.md)). No migration is needed.

1. `messages/{code}` in `common` and in every module, with the files and keys of `messages/en`.
2. A line in `cargopilot.languages`: the code, and the name in the language itself.
3. In the frontend `messages/{code}`, and the code and name in `LANGUAGES` and `LANGUAGE_NAMES` of `src/common/navigation/address.ts`.
4. `node scripts/spec-check.mjs` says what is missing. The backend does not start without the texts.

## Time

One moment, with its hour, minute, second and millisecond, in three places:

| Where | Form |
| --- | --- |
| Database | `timestamptz`: PostgreSQL keeps it as a whole number in UTC, so comparing is comparing numbers |
| Java | `Instant` |
| Answer | `{ "epoch": 1784116800123, "local": "2026-07-15T08:00:00.123-04:00", "zone": "America/Toronto", "offset": "-04:00" }` |

The zone is the one of the user's office. It is read with the rights of the user on every request, so a user who moves to another
office sees the new clock at the next one.

Before adding a time field, decide which kind it is ([ADR 0014](decisions/0014-time-and-office-time-zone.md)):

| Field | Do this |
| --- | --- |
| Invoice date, due date | `LocalDate` and `date`, never epoch: epoch would move it to the day before in an office further west |
| Departure, arrival | `Instant` and the time zone of the port |
| "Today", a filter by day | From midnight to the next midnight in the user's office. Never add 24 hours: a day has 23 or 25 when clocks change |
| A time on an invoice or in EDI | The clock of the document's office, not of the reader |

## While developing

`gradlew :app:bootRun --args=--spring.profiles.active=dev` starts it. DevTools restarts it when classes are compiled again. The
log shows each step and statement with its duration ([ADR 0017](decisions/0017-logging.md)).
