package cargopilot.backend.platform.application.service.choice;

import cargopilot.backend.common.choices.ChoiceUse;
import cargopilot.backend.common.error.FieldError;
import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.mapping.TextCleaner;
import cargopilot.backend.common.saving.step.Saving;
import cargopilot.backend.common.saving.table.SavingTable;
import cargopilot.backend.common.saving.table.TableSteps;
import cargopilot.backend.platform.application.dto.choice.ChangedChoice;
import cargopilot.backend.platform.application.dto.choice.NewChoice;
import cargopilot.backend.platform.application.port.out.ChoiceStore;
import cargopilot.backend.platform.domain.model.Choice;
import cargopilot.backend.platform.domain.model.ChoiceListKind;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Made for one save of one list, because its checks need the whole list. Rule numbers: app-document/01-business/code-lists.md. */
class ChoiceSave implements TableSteps<NewChoice, ChangedChoice, Choice> {
    private static final String LIST_FIXED = "listFixed";
    private static final String LAST_CHOICE = "lastChoice";
    private static final String CHOICE_IN_USE = "choiceInUse";

    private final ChoiceStore repository;
    private final Languages languages;
    private final List<ChoiceUse> uses;
    private final String list;
    private final boolean fixed;
    private final List<Choice> known;

    /**
     * @param uses of this list
     * @param known all its choices, locked
     */
    ChoiceSave(ChoiceStore repository, Languages languages, List<ChoiceUse> uses, String list, ChoiceListKind kind, List<Choice> known) {
        this.repository = repository;
        this.languages = languages;
        this.uses = uses;
        this.list = list;
        this.fixed = kind == ChoiceListKind.FIXED;
        this.known = known;
    }

    @Override
    public String name() {
        return "choice";
    }

    @Override
    public ChoiceStore repository() {
        return repository;
    }

    /** None of another list. */
    @Override
    public Collection<Choice> findAll(Set<Long> ids) {
        return known;
    }

    /** Whether it was active. */
    @Override
    public Object remember(Choice choice) {
        return choice.isActive();
    }

    @Override
    public Choice create(NewChoice body) {
        var choice = new Choice(list, body.code());
        choice.change(TextCleaner.clean(body.name()), names(body.names(), Map.of()), body.sortOrder(), body.active(), TextCleaner.clean(body.remark()));
        return choice;
    }

    @Override
    public void change(Choice choice, ChangedChoice body) {
        choice.change(TextCleaner.clean(body.name()), names(body.names(), choice.getNames()), body.sortOrder(), body.active(), TextCleaner.clean(body.remark()));
    }

    /** Refuses a language that is not supported. */
    private Map<String, String> names(Map<String, String> sent, Map<String, String> had) {
        return Names.checked("names", sent, had, languages);
    }

    /** Those of a fixed list are only renamed, ordered and hidden. */
    @Override
    public void checkDelete(Saving<Choice> saving) {
        if (fixed || saving.record().isProduct()) {
            saving.wrong("code", FieldError.INVALID);
        }
    }

    @Override
    public void checkTable(SavingTable<NewChoice, ChangedChoice, Choice> table) {
        if (fixed) {
            table.added().forEach(row -> row.saving().wrong("code", LIST_FIXED));
            checkLastActive(table);
            return;
        }
        // A code that is deleted in the same save counts as well: the new choice would be taken for the old one.
        table.requireFree("code", NewChoice::code, known.stream().map(Choice::getCode).toList());
        checkUsed(table);
    }

    /** Rule 6: every row that would take the last active choice away. */
    private void checkLastActive(SavingTable<NewChoice, ChangedChoice, Choice> table) {
        // As sent, because a row that is wrong in something else has not changed its record.
        var wanted = table.changed().stream().map(SavingTable.Row::sent).collect(Collectors.toMap(ChangedChoice::id, ChangedChoice::active, (first, second) -> second));
        if (known.stream().noneMatch(choice -> wanted.getOrDefault(choice.getId(), choice.isActive()))) {
            table.changed().stream().map(SavingTable.Row::saving).filter(saving -> Boolean.TRUE.equals(saving.stored(Boolean.class)))
                    .forEach(saving -> saving.wrong("active", LAST_CHOICE));
        }
    }

    /** Asked only after the rows are locked, so that no record can get one of them any more. */
    private void checkUsed(SavingTable<NewChoice, ChangedChoice, Choice> table) {
        var free = table.deleted().stream().map(SavingTable.Row::saving).filter(saving -> saving.record() != null && !saving.record().isProduct()).toList();
        if (free.isEmpty()) {
            return;
        }
        var codes = free.stream().map(saving -> saving.record().getCode()).toList();
        var used = uses.stream().flatMap(use -> use.used(codes).stream()).collect(Collectors.toSet());
        free.stream().filter(saving -> used.contains(saving.record().getCode())).forEach(saving -> saving.wrong("code", CHOICE_IN_USE));
    }
}
