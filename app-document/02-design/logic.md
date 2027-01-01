# Logic of a program: design

- **Status:** Approved (2026-12-27, by the owner), with values that are typed in for "Try it". Built, for partners and locations.
- **Business:** [Logic without a release](../01-business/logic-without-release.md)
- **Module:** `common/saving`, `catalog`, `master`; `app-fe/src/system/programs` and `app-fe/src/common/api`
- **Decision:** [ADR 0035](decisions/0035-one-way-to-save.md)

## Screen

The side panel of a program gets a third tab, "Logic", built like "Buttons": a list, and one rule at a time.

```text
MDM_CMP_PTN  Partners                    x     MDM_CMP_PTN  Partners                    x
Details | Buttons | Logic                      Details | Buttons | Logic
------------------------------------------     ------------------------------------------
BEFORE SAVING                                  < All rules            Tax id needed
1. FILL IN                                      Name       [ Tax id needed            ]
   (none)                                       State      (o) on  ( ) off  ( ) draft
2. REFUSE                                       Companies  (o) all ( ) only [ ACME x  v ]
   Tax id needed       ACME          on
   No own mail         all companies draft      When ALL are true
3. WARN                                           [ active v ] [ is v ]       [ yes v ]  x
   Mail is missing     all companies on           [ tax id v ] [ is empty v ]            x
                                                  + Condition
                                                Then       [ refuse v ]
                                                At field   [ tax id v ]
                                                Message    [ An active partner needs a tax id ]
                                                           Other languages ...
                                                [ Try it ]  [ Earlier versions ]
                                               ------------------------------------------
                          New  Discard  Save                       Discard  Save
```

| Subject | Design |
| --- | --- |
| List | In the order in which the rules run: fill in, refuse, warn. Dragging or the two arrows change the order within one of the three. Only for "fill in" does it change a result: the first one that fills a field wins |
| One rule | A click opens it in the same panel. Going back to the list loses nothing |
| Then: fill in | A field that is empty, and the value for it, in place of the message |
| Then: refuse, warn | The field where the message stands, and the text, with other languages as for names |
| Save | One for all rules of the program. It asks first. When a rule that refuses is on and is new or changed, the question names it and its companies: it can stop their work at once |
| Marks | "Not in this version" for a rule whose field is missing |
| Program without such a save | The tab says so. A program that shows the page of another one says where the rules of that page are set |
| Changes in the table | Do not matter here, unlike for buttons: rules have a version of their own |

### Try it

It opens below the rule: the fields of a record to type into, "before" and "now", and the result as the user would get it. It uses what stands in the form, also when it is not saved.
Nothing of any company is read or written.

### Earlier versions

A list of when, who and what the rule was. "Use this one" puts the old values into the form; Save makes them count. So bringing back is a normal change, with its question and its line in the log.
A rule that was deleted has no such list, because nothing is left to open it from. Turning a rule off keeps it.

## What the user of a company sees

- **Refused:** the message at its field, like every other refusal.
- **Filled in:** the value stands there after the save.
- **Warned:** a second question after the usual one, with all warnings: "Save anyway" or "Back". "Back" leaves everything typed, with the messages at their fields.

## How a rule is worked out

1. `SaveSteps` of a record names its program and its fields. This is the only place where a developer makes a record ready for rules:

```java
private static final RecordFields<TradePartner> FIELDS = RecordFields.<TradePartner>of("MDM_CMP_PTN", PartnerRequest.class)
        .text("code", TradePartner::getCode)                              // can only be asked
        .text("taxId", TradePartner::getTaxId, TradePartner::setTaxId)    // can be filled in too
        .yesNo("active", TradePartner::isActive);

public RecordFields<TradePartner> fields() { return FIELDS; }
```

   Locations offer code, name, country, kinds, time zone and active, **all of them only to be asked**: the source requires each of them, so none is ever empty. `kinds` is one text in the order of the product, with a space
   between, such as `SEAPORT AIRPORT`; "is SEAPORT" therefore means a seaport and nothing else.

   The names are those of the request, whose annotations say what may be filled in. A record without `fields()` takes no rules.

2. `RecordGate` asks for the rules of this company and program, then: keep the values from before, fill in by the source, fill in by rules, calculate by the source, check by the source, check by rules, write.
3. The refusals of the source and those of the rules are answered together. Warnings are only looked at when nothing is refused.

| Comparison | Meaning |
| --- | --- |
| is, is not, is one of, is empty, is not empty | As for buttons, compared exactly, capitals too |
| **was changed** | Differs from the stored record. Never true for a new one |

- A rule that refuses or warns needs a condition: without one it would stop every save.
- A value to fill in is checked when the *rule* is saved, against the limits of the request (`Validator.validateValue`). Otherwise a rule could put in what a user may not type. The value is fixed
  text; one that is worked out, such as the country of the office, is not in this version.
- The names of fields stay English in the rule; people read their label from `messages`.
- Messages are shown as plain text.

## Tables

`catalog.program_rules`, one row for each saved version of all rules of a program. The latest counts. Rows are never changed or deleted.

| Column | Holds |
| --- | --- |
| `program_id`, `number` | Unique together: two administrators who save at once cannot both make number 7 |
| `rules` | `jsonb`: `lastId`, the highest `id` so far, and a list of `{id, name, state, companies, conditions, action, field, value, message, messages}`. `companies` is null for all |
| The columns of every entity | Who and when |

- `id` is a number that a program never uses twice, so an old version finds its rule again.
- Not in `program.buttons` or its version: saving rules would otherwise fail while the table holds a change of the program, as buttons do.
- The rules are in the memory of the application, as subscriptions are (`CatalogCopy`), so a save costs no query more. They count from the next save.
- At most 50 rules for a program, 10 conditions for a rule, 200 characters for a message.

## Calls

| Call | |
| --- | --- |
| `GET /api/system/programs/{code}/rules` | `{code, number, setAt, fields, rules}`. `setAt` is the other program when the page belongs to it. `fields`: `{name, values, fill}`, with `values` empty for a free text. `rules`: `{missing, rule}` |
| `PUT`, the same | `{number, rules}`, all of them in their order. Wrong values are said at their field, such as `rules[2].conditions[0]`. A rule whose field is missing may stay, and be turned off; 409 `staleVersion` when somebody was faster |
| `GET /api/system/programs/{code}/rules/{id}/versions` | `[{number, time, by, rule}]`, only those where this rule differs from the version before |
| `POST /api/system/programs/{code}/rules/try` | `{rule, before, now}`; `before` is null for a new record. Answers `{met, value, message}` and changes nothing |

### Refusing and warning

No new shape of an answer. In the usual `fields`, the `code` of a rule is `rule:` and its id, and the text is the one that was typed:

```json
{ "status": 409, "code": "warningsToAccept", "fields": [{ "name": "email", "code": "rule:3", "message": "This partner has no mail" }] }
```

- A rule that refuses answers 400 `validation`, together with whatever else is wrong.
- A warning of the source has the `code` of its text, such as `creditLimit`, and is accepted by that code.
- To go on, the same call is sent again with the header `Accepted-Warnings: 3`. Only the named rules are passed over, and only those that warn. A new warning asks again.
- The client in `src/common/api` asks this question for every call, so that no screen can forget it. The header must be let through by `forward.ts` of the frontend.

## Between modules

`common/saving` has the rules as an interface, `RuleSource`, and works them out. `catalog` supplies them, as it does for subscriptions. The conditions of buttons move from `platform.api` to `common`, so that
there is one way to compare; what is stored for buttons stays the same. `master` says its fields and knows nothing of rules.

## Both sites

Rules are set in `/system` only, and count for saves of companies. The records of `/system` itself, such as customers, get no rules: the only one who saves them is the one who would set the rules.

## Not in this version

- Actions after saving, formulas, "or" between conditions (two rules do that), comparing two fields, numbers and dates. Partners and locations have neither numbers nor dates. Asking whether a location is *also* a seaport would need "contains".
- Whole tables: `RecordGate` applies rules to every row, but no table declares its fields. Customers and choices take none.
- **Users and offices.** They are saved through `RecordGate` and declare no fields: a rule there could lock out a company, and its own administrator could not undo it.
- Keeping who accepted which warning.

## Risks

- **A rule can stop a whole company.** Against it: the question at saving, "Try it", one click to turn it off, and it counts at once.
- **Old records.** A partner saved long ago without a tax id is refused when somebody corrects only its address. That is the rule the owner approved; "was changed" softens it where needed.
- **Several copies of the application.** Only the one that saved learns of the change at once, as with subscriptions today ([ADR 0009](decisions/0009-tenant-catalog.md)). This must be solved before a second one runs.
- **Hard to undo:** the form of a rule in `jsonb`, as old versions are kept, and `Accepted-Warnings`, once others call us.

## Rejected alternatives

- **One row for each rule, and a table of its history.** Two places to keep equal, and the order of the rules has no version.
- **The fields in a `.yml`, as for buttons.** The backend must read and fill them, and a mistake in a name would show only while saving. In Java the compiler finds it.
- **The rules in each company's database.** A rule for all would have to be written into every one of them.
- **A list of warnings as a new part of an answer.** Every caller would have to learn it. A field with a message is what all screens show already.
- **Accepting warnings in the body.** Every request of every screen would need one field more.

## Answered by the owner on 2026-12-27

- "Try it" reads no partner of a company: values are typed in. A system administrator cannot see the records of companies today, and this would open them.

## Open question

1. **Two or three real rules from the work.** The rules above are invented. Real ones show whether these comparisons are enough.

## Tasks

- [x] 1. The fields of a record, the values from before, and rules that fill in and refuse, in `RecordGate`; one way to compare for buttons and rules (AC-1, 7)
- [x] 2. The table, the calls to read and save, companies, the log, and the copy in memory (AC-1, 4, 5, 6)
- [x] 3. Warnings, in the backend and as a question in the frontend (AC-2)
- [x] 4. The tab "Logic": list, one rule, saving (E2E of AC-1, 2, 5, 6)
- [x] 5. "Try it" and "Earlier versions" (AC-3, 4)
