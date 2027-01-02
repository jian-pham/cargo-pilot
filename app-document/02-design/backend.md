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
- A topic with options or actions has packages by what a class is for. `trial` is the example:

  ```text
  service/
    demo/             DemoOrderServiceImpl, which the controller calls through its port, and DemoOrderSteps: all that the gate can do with an order
      save/           DemoOrderSave: how a record is made, changed and checked, and which steps run
      step/           one class for each option, and what only a step saves, such as DemoTaskSave
      action/         an action that is too large for a lambda; the demo has none
      util/           helpers that decide nothing for a save, such as DemoOrderAnswers
    logic/            logic of options that several records or steps share: CreditLimit
  ```

  The first part may use all others, `action` and `save` use `step`, and `step` uses `logic`. A topic with few classes stays flat; a large one without options has `save` and `util` only, such as `service.program`.
- Another adapter is named after what it speaks to: `adapter.out.redis`, `adapter.in.startup`.
- A new repository: the port `{Record}Store` in `port.out` extends `RecordStore` with the questions of the application, and `{Record}Repository` extends `JpaRepository` and the port, with the queries.
- A file has one job. A class of more than about 200 lines, or a method that does not fit on a screen, is split by what its parts do.

`common.saving` is sorted in the same way:

| Package | What is there | A module |
| --- | --- | --- |
| `saving` | `RecordGate`, and the calls that its `with` answers | calls it |
| `saving.step` | `SaveSteps`, `OptStep`, `ViewStep`, `RecordAction`, `SystemStep`, `Answers`, and `Saving`, which they are given | implements them |
| `saving.table` | The same for a whole table: `TableSteps`, `TableChanges` | implements and sends them |
| `saving.internal` | How `RecordGate` works | never uses it; `HexagonalTest` looks |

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
| Saving a business record | `RecordGate`, with a `{Record}Save` of the module that says what is special: see below | `repository.save` in a service |
| Something at every save of a company | A `SystemStep`: see below | A call in each service |
| Two people editing | `RecordGate` checks it. In a service that is not moved yet: `Problem.checkVersion(sent, stored)` | |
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

Every business record goes through `RecordGate` ([ADR 0035](decisions/0035-one-way-to-save.md), [ADR 0039](decisions/0039-one-readable-crud.md)), which has `create`, `update`, `delete`, `saveTable`, `run` and `view`.
Each method shows its order from top to bottom. `LocationSave` is the example.

1. A class `{Record}Save` in `application.service`, with `@Component`, that implements `SaveSteps`. A class and no `record`, because Spring makes a subclass of it.
2. `create` and `change` copy and fill in, and refuse nothing. `calculate` works out what follows from that, after the rules filled in; it leaves alone what is still wrong. `check` names **everything** that is wrong with `saving.wrong(field, code)`, and changes nothing.
3. [Lines in a table of their own](#lines-of-a-record) are filled in by `create` and `change`, and written with the record. `writeLines` is for what needs the id of a new record, such as the link of a new user. `after` tells others through the `Outbox`, or saves another record through the `api` of its module. It never changes the record again: that is refused.
4. `fields()` when the system administrator may set [rules](logic.md) for it: a `RecordFields` with the program, the request and every field that a rule can ask. Give the setter only for a field that a rule may fill in.
   Then the label of each field in `messages/*/system/programButtons.json`, which buttons use too.
5. The service calls `RecordGate` in a method with `@Transactional`. For the catalog that is `@Transactional(CatalogDatabase.TRANSACTIONS)`.
6. When `check` or `after` must know what was stored, `remember` answers it and `saving.stored(…)` reads it. By then the record has its new values, and a query for its kind finds them too.

```java
gate.create(steps, body, mapper::toResponse);
gate.update(steps, id, body.version(), body, mapper::toResponse);
gate.delete(steps, id, version);
```

**Logic of one method** ([ADR 0042](decisions/0042-logic-of-one-call.md)). A method of a service that does more than the others adds it with `gate.with`, in the middle of the save. `DemoOrderServiceImpl.create` is the example, without the `after`:

```java
return gate.with(steps.save())
        .before(DemoOrderServiceImpl::leaveOutEmptyLines)    // fills in and works out
        .check(DemoOrderServiceImpl::requireAnAmount)        // saving.wrong, saving.warn
        .after(saving -> gate.create(taskSteps, saving.record()))    // another record, in the same transaction
        .create(body, answers);                              // or update, delete, saveTable
```

- Each can be written several times, and they run in that order: after the same step of the `{Record}Save`, before the options. So an amount that an option works out is not there yet in `before`; `check` sees it.
- Deleting has `checkDelete` and `afterDelete`. `before`, `check` and `after` do not run for a deleted record, also not for a deleted row of a table.
- An action takes the same: `gate.with(action).check(…).run(id, version, answers)`. `before` runs when the action has changed the record.
- Two methods need the same logic? One private method answers `gate.with(steps).before(…)`, and both end it. Nothing added changes a call that exists, so it can be kept.

| The logic is for | Where |
| --- | --- |
| Every save of the record, also from the table, an import or another record | The `{Record}Save` |
| One method, or a few | `gate.with` in the service |
| Some companies | An [option](#add-a-logic-option), never an `if` in the service |

Steps that grow beyond a few private methods get a class in `save`, and the service only names its methods.

## Lines of a record

Such as the containers of a bill ([ADR 0043](decisions/0043-lines-of-a-record.md)). They are `jsonb` in the record while nothing else needs one of them. In a table of their own `DemoOrderLine` is the example:

1. The line extends `RecordLine` and points to its record with a lazy `@ManyToOne` that is `@NotInHistory`. Its table has `place`. A number that must be unique among them: say it in `check`, and make the constraint `deferrable initially deferred`.
2. The record has the list as `DemoOrder.lines` has it: `mappedBy`, `cascade = ALL`, `orphanRemoval`, `@OrderBy("place")`, `@BatchSize`. No setter: to leave a line out, remove it from the list.
3. In the request a line is a `SentLine` with an id, null for a new one. In the answer it has its id, and the screen sends that back. **Without it the line is deleted and made again.**
4. The mapper ignores the list, and `create` and `change` call `RecordLines.merge`. The version of the record then rises at every save, so nobody overwrites the line of somebody else.
5. Must a check or an `after` know what became of the lines? `remember` answers `StoredLines.of(…)`, and `compare` says which were added, changed and removed. Ask again in `after`: only then a new line has its id.
6. An action that changes a line calls `record.touch()`. **The gate does not notice when it is forgotten**, nor a line that is changed in `after`.

**A save inside a save.** `RecordGate` knows which saves are open on the thread. It refuses a record that is being saved already, and more than five saves inside each other. Both are mistakes in the program, an `IllegalStateException` that names the chain:
`demo order 42 is being saved already: demo order 42 -> demo task 7 -> demo order 42`.

**A whole table** ([ADR 0030](decisions/0030-a-table-is-saved-as-a-whole.md)): `CustomerSave` is the example, `ChoiceSave` the one with deleting. The class implements `TableSteps`, the DTO of a changed or deleted row `StoredRow`,
and the service calls `gate.saveTable(steps, new TableChanges<>(added, changed, deleted))`. `checkTable` says what only the rows together show; `table.requireFree` finds a code that is taken or sent twice.
The names of the rows, unknown ones and old versions are the work of the frame.

## Add an action

Confirm, issue or cancel change the state of a stored record. They take the way of every save, `gate.run(action, id, version)`, in a method with `@Transactional`.

```java
this.issue = RecordAction.of("issue", save, to(DemoState.ISSUED, order -> order.setInvoiceNumber(…)));
this.confirm = RecordAction.of("confirm", save, to(DemoState.CONFIRMED, order -> {}), limit);    // with an option
```

The name is a verb for the log, `save` the `{Record}Save`, and the lambda is `change`: it refuses a wrong state before it changes anything. An action with a `check` or an `after` of its own is a class that implements `RecordAction`.

**A record with actions** has one class that names all that can be done with it, as `DemoOrderSteps`. A new action is one line there, and a method in the service and the controller. The constructor of the service stays.

- The order is version, `change`, `before` of the options, checks, write, after. `check` runs **after** `change`: what it must know of the old state it gets from `remember`, with `saving.stored(…)`.
- An action has its own `check`, `after` and `options()`. Those of the record's save do not run.
- Rules, required fields and choice lists count only for what the action itself brings about. So an old record that breaks a newer rule can still be cancelled, and an action is no way around a rule. A rule never fills in here.
- A kept option that only an action uses is named in `keeps()` of the `{Record}Save`, as `step.option()`. Otherwise the action is refused, because no new record would have the choice.
- What a state forbids for the form and the table is checked in `check` and `checkDelete` of the `{Record}Save`, as in `DemoOrderSave`.
- The call has a `version` **and** `@Once`. The version refuses an action on an order that changed meanwhile. The key gives back an answer that was lost: the form then shows the new state, and not a stale one.
  The hook calls `api.create` with a `useSaveKey()` for each action.
- Its button is data: [Add a function for buttons](#add-a-function-for-buttons).

## Add a step for the whole system

A component in `common` that implements `SystemStep` runs at every create, update, delete and action of a company's records, and at each row of a table. No module lists it.

```java
@Component
class SaveCount implements SystemStep {
    public void after(SystemSaving saving) { … }    // saving.verb(), name(), id(), at(), user(), office(), options()
}
```

- `check` may refuse with `wrong` or ask with `warn`. The question shows only the text, without the field, so a text about a line names the line. `id()` is still null there for a new record.
- It gets no way to the record, cannot use `RecordGate`, and must be quick. What the catalog saves for `/system` does not come here.
- `SaveLog` is the first one: one line for each saved record after the commit, in the logger `cargopilot.save`. It holds no value of the record, and an option that is a number is named without its number. An option whose `when` was false is `skipped`:

```text
update demo order 42: …, demo.currency=ANY, demo.foreign=EXPLAINED skipped, demo.tax=VAT, demo.limit=OFF, …
```

## Add a function for buttons

A button of a screen calls a function that the page declares ([Buttons](buttons.md)). Needed are:

1. The call, with a permission of its own when it must be refused apart, by the steps above.
2. A line under `functions` of the page in `page-buttons/<module>.yml`: its name, the `rights` of its calls and its `places`. A page that is not there yet gets an entry with its places and fields.
3. When the page brings a button for it: a line under `buttons`, and a control `{thing}:{id}` in both databases, by migrations. Give it to the roles that could do it before.
4. In the frontend the code, in `functions` of `PageButtons` or `useRowButtons`, and its text in `messages/*/system/programButtons.json`.

`node scripts/spec-check.mjs` says what of the fourth is missing.

## Add a logic option

Only when no other home fits: the table in [ADR 0036](decisions/0036-logic-options.md#decision).

1. A constant in `domain.model.{Subject}Logic` of the module, by `LogicOption.choice` or `LogicOption.number`, and in the list of its `ModuleLogic` bean. The choices are an enum that names ways to work, never `YES` and `NO`. `.in("MX", …)` gives a country another default.
2. Which choice counts for a stored record? What calculates an amount is **kept**: the record stays with the choice it was made with. That is so without a word. What only allows or refuses follows the company of **today**: `.asOfToday()`.
3. **One** class reads the constant: an `OptStep`, or a class of [shared logic](#logic-that-several-records-share). A `switch` over the choices, without `default`.
4. Texts under `logic.{name}`, `logic.{name}.help` and `logic.{name}.{CHOICE}` in every language. The help says for which records it counts.
5. A test of each choice in that class.

`LogicOptionsTest` fails when 3 or 4 is missing. Removing a choice needs a migration of `catalog.tenant.logic`.

What the option changes on the screens is in the sheet of the frontend module, `opts.ts`. One that changes nothing else is made `.onScreen()` and has no class. A number that a screen follows as a limit is made `.shown()`; any other number is told to nobody.

The answer about a record whose screen is a `ScreenGate` has `gate.choicesOf(steps, record)` as its `choices`: every choice that counts for it, kept or of today. The screen sends them back with the save and the deletion, and
`RecordGate` refuses it with `settingsChanged` when one of them counts no more.

The `{Record}Save` of such a record also answers `needsSeenChoices()` with true. Creating, changing or deleting one is then refused with `settingsMissing` unless the call names **every** choice of `choicesOf`, before anything is changed or written: a screen whose
settings did not load cannot save. Deleting is asked too, because a choice may be a warning that only the screen shows. Without the method, a call that names none is not asked, as from the older screens. A save inside another one is never asked, and neither are an action or a whole table: they are not
compared with what the screen saw today either, and their steps check by the choice that counts. Every option that a step or `keeps()` names must then be told to the screens: a number only is when it is `.shown()`.

### A step of a save

An `OptStep` with `before`, `check` and `after`, and `checkDelete` and `afterDelete` for deleting ([ADR 0038](decisions/0038-options-act-everywhere.md)), listed in `options()` of the `{Record}Save`. `PlaceStep` of the module `trial` is the example.

A record that keeps choices implements `KeepsChoices`. `RecordGate` fills in every kept option that `options()` and `keeps()` name, before the first step runs; the module does nothing for it. An option that the record was given already stays.
A record that lets somebody try an option of today answers `isTried`, as `DemoOrder` does. The choice then comes from the record, for the steps and for `SaveLog` alike; a step never looks for it itself.

`options()` only **declares** which steps there are. In which order they run is set for each company ([ADR 0041](decisions/0041-order-of-options.md)); the order in the code counts where nothing was set. A step that reads, in `when` or `before`, what another one fills in says so:

```java
/** From TaxStep: a tax is rounded for the currency. */
@Override
public List<Class<? extends OptStep<DemoOrder, ?>>> needs() {
    return List.of(CurrencyStep.class);
}
```

That one then always runs first. **Forgetting it is found by nobody**, so a step that fills in an amount has a test of the amount. In `check` every step has filled in already, but one that asks `saving.isRefused()` needs the steps that refuse what it cannot work with, as `LimitStep` does.

**Only for some records?** Then the step says `when`:

```java
/** An order in another currency than that of the company. From ForeignStep. */
@Override
public boolean when(Saving<DemoOrder> saving) {
    String currency = saving.record().getCurrency();
    return Amounts.isCurrency(currency) && !currency.equals(companies.currencyOf(TenantContext.current()));
}
```

- It asks the **record** for a fact, never the user, the name of a company or the code of a branch. It makes no query and changes nothing, and a field may still be missing.
- It is asked once, right before `before` or `checkDelete`, so it sees what earlier steps filled in. When it is false, nothing of the step runs in this save.
- The logic for one company is an option that is off and is switched on for it. The logic for a country is `.in(…)`.

### Logic that several records share

Logic that one record uses stays in its step. When a second one needs it, it becomes a class of its own that knows no record, no screen and no save. It takes facts and gives an answer:

```java
@OptionLogic                                        // makes it a component too
public class CreditLimit {
    public LogicOption<CreditAction> optionOfCustomers() { return BillLogic.CREDIT; }
    public Answer ofCustomer(CreditAction choice, long customer, long bill, BigDecimal total) { … }
}

@Component
class BillCreditStep implements OptStep<Bill, CreditAction> {
    public LogicOption<CreditAction> option() { return credit.optionOfCustomers(); }     // not the constant: one class reads it
    public void check(CreditAction choice, Saving<Bill> saving) { … }                    // says which fields are meant, and where the answer is shown
}
```

- A button, an import or a print calls the same class directly.
- **Calls go one way:** service of a record, then `RecordGate` and the steps, then the logic, then data. The logic never uses `RecordGate`, a `Saving`, a step, a service or the logic of another option. A step that needs what another one worked out reads it from the record.
- Several modules use it? Then it stands in the `api` of the module that owns the decision. Data of a module that uses it comes through an interface that this `api` declares and the other module implements.
- What acts differently on two screens is two options.

`LogicDirectionTest` fails when a call goes the other way, and when a class that reads an option is neither `@OptionLogic` nor an `OptStep`. It lets an `api` interface through, so a service hidden behind one is not found.

### A step that changes what is read

The same class implements `ViewStep` too. It makes another answer, for one record and for each row of a list:

```java
class NoteStep implements OptStep<DemoOrder, DemoNote>, ViewStep<DemoOrder, DemoOrderResponse, DemoNote> {
    public DemoOrderResponse view(DemoNote choice, DemoOrder order, DemoOrderResponse answer) {
        return switch (choice) {
            case SHOWN -> answer;
            case HIDDEN -> mapper.withoutNote(answer);
        };
    }
}

gate.view(steps, order, answers);                // one
gate.view(steps, page.getContent(), answers);    // the rows of a list, for PageResult.of(query, page, rows)
```

- After a save the gate does it by itself when it is given the answers: `gate.create(steps, body, answers)`. Without them it gives the record back, for a step that saves another one.
- It never changes the record and makes no query: the service loads what it needs once for the whole list.
- `when` is asked here too. `saving.stored(…)` is null then.
- **A field that is hidden comes back empty from the form.** The `before` of the same step must put the stored value back, or saving deletes it. Test that. Such an option is kept, not `.asOfToday()`: a form that was opened before the company chose otherwise would delete the value.
- Hiding is no protection: the history still shows the value.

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
