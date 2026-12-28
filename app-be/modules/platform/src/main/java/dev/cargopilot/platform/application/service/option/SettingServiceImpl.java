package dev.cargopilot.platform.application.service.option;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.choice.ChoiceOption;
import dev.cargopilot.platform.application.dto.option.ColumnResponse;
import dev.cargopilot.platform.application.dto.option.ColumnsChange;
import dev.cargopilot.platform.application.dto.option.SettingsResponse;
import dev.cargopilot.platform.application.port.in.SettingService;
import dev.cargopilot.platform.application.port.out.ChoiceStore;
import dev.cargopilot.platform.application.port.out.ProgramStore;
import dev.cargopilot.platform.application.port.out.SettingValueStore;
import dev.cargopilot.platform.application.service.option.SettingResolver.Stored;
import dev.cargopilot.platform.domain.error.PlatformError;
import dev.cargopilot.platform.domain.model.Choice;
import dev.cargopilot.platform.domain.model.ChoiceListDeclarations;
import dev.cargopilot.platform.domain.model.SettingDeclarations;
import dev.cargopilot.platform.domain.model.SettingValue;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(readOnly = true)
class SettingServiceImpl implements SettingService {
    private final SettingDeclarations declared;
    private final SettingValueStore values;
    private final ProgramStore programs;
    private final ChoiceListDeclarations lists;
    private final ChoiceStore choices;
    private final OptionValues optionValues;
    private final JsonMapper json;

    SettingServiceImpl(SettingDeclarations declared, SettingValueStore values, ProgramStore programs, ChoiceListDeclarations lists,
            ChoiceStore choices, OptionValues optionValues, JsonMapper json) {
        this.declared = declared;
        this.values = values;
        this.programs = programs;
        this.lists = lists;
        this.choices = choices;
        this.optionValues = optionValues;
        this.json = json;
    }

    @Override
    public SettingsResponse of(String place, RequestContext caller) {
        mustOpen(place, caller);
        return answer(place, caller);
    }

    @Override
    @Transactional
    public SettingsResponse arrange(String place, ColumnsChange body, RequestContext caller) {
        mustOpen(place, caller);
        var wanted = optionValues.acceptedColumns("columns", place, body.columns());
        if (resolver(place, caller.loginId()).columnsLocked(place)) {
            throw Problem.of(PlatformError.SETTING_LOCKED, "the company locked the columns of " + place);
        }
        var own = values.findByPlaceAndNameAndLoginId(place, SettingDeclarations.COLUMNS, caller.loginId())
                .orElseGet(() -> new SettingValue(place, SettingDeclarations.COLUMNS, caller.loginId()));
        // PostgreSQL writes jsonb its own way, so the texts of equal values differ.
        if (own.getValue() == null || !json.readTree(own.getValue()).equals(wanted)) {
            own.setValue(wanted.toString());
            values.saveAndFlush(own);
        }
        return answer(place, caller);
    }

    @Override
    @Transactional
    public void forget(String place, RequestContext caller) {
        mustOpen(place, caller);
        values.findByPlaceAndNameAndLoginId(place, SettingDeclarations.COLUMNS, caller.loginId()).ifPresent(values::delete);
    }

    /** A screen that the user cannot open, or that has nothing to set, does not exist for them. */
    private void mustOpen(String place, RequestContext caller) {
        if (!declared.places().containsKey(place) || programs.findMenu(caller.permissions(), false).stream().noneMatch(program -> program.getCode().equals(place))) {
            throw Problem.notFound("settings of", place);
        }
    }

    private SettingResolver resolver(String place, String loginId) {
        return new SettingResolver(declared, values.findFor(loginId, SettingResolver.placesOf(declared, place)).stream()
                .map(value -> new Stored(value.getPlace(), value.getName(), value.getLoginId() != null, json.readTree(value.getValue()), value.isLocked())).toList());
    }

    private SettingsResponse answer(String place, RequestContext caller) {
        var resolver = resolver(place, caller.loginId());
        var popups = new LinkedHashMap<String, Map<String, JsonNode>>();
        declared.places().get(place).popups().forEach(popup -> popups.put(popup, resolver.ofPopup(place, popup)));
        var arranged = resolver.columns(place);
        return new SettingsResponse(place, resolver.ofScreen(place), popups,
                columns(place, arranged.map(Stored::value).orElse(null)),
                arranged.filter(Stored::own).isPresent(), resolver.columnsLocked(place), choices(place, caller.locale()),
                resolver.labels(place, caller.locale()));
    }

    private List<ColumnResponse> columns(String place, JsonNode arranged) {
        var known = declared.places().get(place).columns();
        return optionValues.allColumns(place, arranged).stream()
                .map(column -> new ColumnResponse(column.name(), column.width(), column.hidden(), known.get(column.name()).fixed())).toList();
    }

    /** By field. One query, and none for a screen without such a field. */
    private Map<String, List<ChoiceOption>> choices(String place, Locale locale) {
        var fields = lists.fieldsOf(place);
        if (fields.isEmpty()) {
            return Map.of();
        }
        var byList = choices.findInOrder(fields.values()).stream().collect(Collectors.groupingBy(Choice::getListCode));
        var answer = new LinkedHashMap<String, List<ChoiceOption>>();
        fields.forEach((field, list) -> answer.put(field, byList.getOrDefault(list, List.of()).stream()
                .map(choice -> new ChoiceOption(choice.getCode(), choice.nameIn(locale), choice.isActive())).toList()));
        return answer;
    }
}
