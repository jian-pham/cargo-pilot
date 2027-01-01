# 0036. An option that changes logic belongs to one decision, in one class

- **Date:** 2026-12-28
- **Status:** Accepted, 2026-12-28. The owner agreed that the system administrator sets these options and a company only sees them, chose the three of the trial, and asked for the code at once.
  [ADR 0038](0038-options-act-everywhere.md) changes points 2 and 5: an option may also act on screens and after a save.
  [ADR 0039](0039-one-readable-crud.md) changes points 2 and 6: logic that several records share is a class of its own, marked `@OptionLogic`, and the option says whether a record keeps its choice.
  What calculates an amount is kept, what only allows or refuses follows the company of today. `Saves` below is now called `RecordGate`.
  The owner approved its [design](../logic-options.md) the same day, after it was built.

## Context

Companies want the same work done differently: VAT added by itself or typed, the exchange rate of one day or of another. In the forwarding systems we know, this became the most expensive part. Seen there, as
observations about design, by counting and reading their source, not by running it:

| Seen | What it costs |
| --- | --- |
| About 400 options in one flat list, two thirds of them a yes or no, most named after one customer | Nobody can say what a company has, or what a switch does |
| An option knows no screen, function or button. One is read by up to 38 screens | A change is tested everywhere, or nowhere |
| About one in five is found in no source file any more | Nobody dares to delete one |
| Three options decide about the date of one exchange rate, and the order of the `if` says which wins | The result depends on a combination that nobody chose |
| Those of saving an invoice are applied in the browser only | An import and a direct call save something else |
| A missing value means another default in different places | Two screens calculate one amount in two ways |

Between a hundred and 170 of them really switch logic. The others are display, first values, reports or connections, which have better homes.

## Decision

1. **An option is a named choice about one decision of a module**, such as "how VAT gets into a bill". It belongs to no screen, function or button; it says which programs it reaches.
2. **One class applies it, in the backend.** Every way to that decision calls this class: a form, a button, an import, EDI. A test fails when a second class reads the option, or none does.
3. **Named choices, never several switches about one thing.** What cannot be combined cannot be chosen. A number is the only other kind.
4. **The system administrator sets it for a company. The company sees it, and cannot change it.** It decides about money and needs testing, as a rule in the tab "Logic" does.
5. **It is the last resort.** The first home that fits is taken:

| | A wish is | Home |
| --- | --- | --- |
| 1 | Who may do it | A [right of a role](../roles-and-controls.md) |
| 2 | A value that is a fact, such as a rate, a tax percentage or a currency | Master data |
| 3 | About another system | The connection of that system |
| 4 | Good for every company | The source, without a choice |
| 5 | What a button opens or passes on | [The button](../buttons.md) |
| 6 | A field required, hidden, renamed or offered first; columns | [Settings of the company](../settings.md) |
| 7 | Fill in, refuse or warn by the values of one record | [A rule](../logic.md) |
| 8 | **Another way to calculate or decide** | **A logic option, here** |

6. **A record keeps what it was made with.** A new choice counts for new records. An old bill is not calculated in a new way because somebody corrects its address.
7. **A stored choice that this version does not know stops the save that needs it.** It never becomes the default silently. A release that removes a choice brings the migration of its values.

## How it looks in code

```java
/** The decisions of bills that companies make differently. */
public final class BillLogic {
    public static final LogicOption<VatWay> VAT = LogicOption.choice("bill.vat", VatWay.BY_HAND, "ACC_OPR_TRL");
    public static final LogicOption<BigDecimal> CREDIT_LIMIT = LogicOption.number("bill.credit-limit", "0", "0", "999999999999", "ACC_OPR_TRL");
}

/** The one class of the decision. */
@Component
class VatCalculation {
    VatWay today() { return logic.get(BillLogic.VAT); }
    List<VatLine> of(VatWay way, …) { return switch (way) { … }; }     // the compiler names a way that is forgotten
}
```

- Declared in Java and not in a `.yml`, for the reason of the fields of a rule: the compiler finds a wrong name, and a `switch` without one of the choices does not compile.
- A module gives its options as a `ModuleLogic` bean. Their texts stand in `messages/{language}` of the module, under `logic.`. A test fails for one without a text or with a program that does not exist.
- Stored in `catalog.tenant.logic`, only what was chosen. It is in the memory of the application, as rules and subscriptions are, so a save costs no query more.
- `Saves` ([ADR 0035](0035-one-way-to-save.md)) got a step `calculate`, after the rules filled in and before everything is checked, so a rule can fill in what the calculation needs and nothing is stored that was calculated from other values.
- The source can warn, with `saving.warn(…)`. The question to the user and the header are those of the rules.

## The trial

A small bill with lines, in a module of its own, `trial`, with three real decisions:

| Option | Choices |
| --- | --- |
| How VAT gets into a bill | Typed by hand; one VAT line; one VAT line for each percentage |
| Which day's exchange rate counts | The day of the bill; the day of departure |
| A customer above the credit limit | Not looked at; asks first; refused. And the limit, a number |

It proves the options. **It is no design of invoices:** the real one needs its own business file. The module, its table and its program can be deleted together. Its form is in [the design](../logic-options.md#the-trial-bill).

## Rejected alternatives

- **Switches for each screen, function or button.** The same decision then has a value for the form, one for the button and one for the import, and they drift apart. "One screen does it differently" is another decision, with a name of its own.
- **The company sets them itself.** Asked and rejected by the owner: a mistake changes amounts, and nobody outside notices.
- **Among the settings of a company, in its own database.** Loading a configuration file or a backup there would change how it calculates.
- **Formulas or scripts.** See [Logic without a release](../../01-business/logic-without-release.md#not-included).
- **A date from which a choice counts,** as [Settings](../settings.md) first planned. A record that keeps its choice answers the same question, and nothing has to be looked up by date.
- **A test of every combination of all options.** It doubles with each one. Each class tests its own choices completely, and classes do not read each other's options.

## Consequences

- A new choice is a release: a constant, its branch, its texts and its test. That is the purpose: somebody has to think about what it means.
- Options of two decisions can still disagree in what a user expects. Whoever adds one says in its help what it depends on.
- Only the process that saved learns of a change at once, as with rules ([ADR 0009](0009-tenant-catalog.md)).
