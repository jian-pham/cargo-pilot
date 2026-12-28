package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.common.i18n.Names;
import dev.cargopilot.common.mapping.TextCleaner;
import dev.cargopilot.common.saving.SaveSteps;
import dev.cargopilot.platform.dto.ChangedChoice;
import dev.cargopilot.platform.dto.NewChoice;
import dev.cargopilot.platform.entity.Choice;
import dev.cargopilot.platform.repository.ChoiceRepository;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Has no checks: they need the whole list, so ChoiceListServiceImpl makes them before the first row is saved. */
@Component
class ChoiceSave implements SaveSteps<ChoiceSave.Added, ChangedChoice, Choice> {
    /** @param list its code */
    record Added(String list, NewChoice row) {}

    private final ChoiceRepository repository;
    private final Languages languages;

    ChoiceSave(ChoiceRepository repository, Languages languages) {
        this.repository = repository;
        this.languages = languages;
    }

    @Override
    public String name() {
        return "choice";
    }

    @Override
    public ChoiceRepository repository() {
        return repository;
    }

    @Override
    public Choice create(Added body) {
        var row = body.row();
        var choice = new Choice(body.list(), row.code());
        choice.change(TextCleaner.clean(row.name()), names(row.names(), Map.of()), row.sortOrder(), row.active(), TextCleaner.clean(row.remark()));
        return choice;
    }

    @Override
    public void change(Choice choice, ChangedChoice body) {
        choice.change(TextCleaner.clean(body.name()), names(body.names(), choice.getNames()), body.sortOrder(), body.active(), TextCleaner.clean(body.remark()));
    }

    /** Refuses a language that is not supported, at the field {@code names}. */
    Map<String, String> names(Map<String, String> sent, Map<String, String> had) {
        return Names.checked("names", sent, had, languages);
    }
}
