package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.config.ChoiceListDeclarations;
import dev.cargopilot.platform.config.SettingDeclarations;
import dev.cargopilot.platform.config.SettingDeclarations.Column;
import dev.cargopilot.platform.constant.PlatformError;
import dev.cargopilot.platform.dto.ChoiceOption;
import dev.cargopilot.platform.dto.ColumnChoice;
import dev.cargopilot.platform.dto.ColumnResponse;
import dev.cargopilot.platform.dto.ColumnsChange;
import dev.cargopilot.platform.dto.SettingsResponse;
import dev.cargopilot.platform.entity.Choice;
import dev.cargopilot.platform.entity.SettingValue;
import dev.cargopilot.platform.repository.ChoiceRepository;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.repository.SettingValueRepository;
import dev.cargopilot.platform.service.SettingService;
import dev.cargopilot.platform.service.impl.SettingResolver.Stored;
import java.util.ArrayList;
import java.util.HashSet;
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
    private final SettingValueRepository values;
    private final ProgramRepository programs;
    private final ChoiceListDeclarations lists;
    private final ChoiceRepository choices;
    private final JsonMapper json;

    SettingServiceImpl(SettingDeclarations declared, SettingValueRepository values, ProgramRepository programs, ChoiceListDeclarations lists,
            ChoiceRepository choices, JsonMapper json) {
        this.declared = declared;
        this.values = values;
        this.programs = programs;
        this.lists = lists;
        this.choices = choices;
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
        check(body.columns(), declared.places().get(place).columns());
        if (resolver(place, caller.loginId()).columnsLocked(place)) {
            throw Problem.of(PlatformError.SETTING_LOCKED, "the company locked the columns of " + place);
        }
        var own = values.findByPlaceAndNameAndLoginId(place, SettingResolver.COLUMNS, caller.loginId())
                .orElseGet(() -> new SettingValue(place, SettingResolver.COLUMNS, caller.loginId()));
        var wanted = json.valueToTree(body.columns());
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
        values.findByPlaceAndNameAndLoginId(place, SettingResolver.COLUMNS, caller.loginId()).ifPresent(values::delete);
    }

    /** A screen that the user cannot open, or that has nothing to set, does not exist for them. */
    private void mustOpen(String place, RequestContext caller) {
        if (!declared.places().containsKey(place) || programs.findMenu(caller.permissions(), false).stream().noneMatch(program -> program.getCode().equals(place))) {
            throw Problem.notFound("settings of", place);
        }
    }

    private static void check(List<ColumnChoice> columns, Map<String, Column> known) {
        var seen = new HashSet<String>();
        for (int i = 0; i < columns.size(); i++) {
            var column = columns.get(i);
            var declared = known.get(column.name());
            if (declared == null || !seen.add(column.name())) {
                throw Problem.field("columns[" + i + "].name", FieldError.INVALID);
            }
            if (declared.fixed() && column.hidden()) {
                throw Problem.field("columns[" + i + "].hidden", FieldError.INVALID);
            }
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
                columns(arranged.map(one -> List.of(json.treeToValue(one.value(), ColumnChoice[].class))).orElse(List.of()), declared.places().get(place).columns()),
                arranged.filter(Stored::own).isPresent(), resolver.columnsLocked(place), choices(place, caller.locale()));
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

    /** The product may have got or lost a column since: one that is gone is left out, and a new one stands at the end. */
    private static List<ColumnResponse> columns(List<ColumnChoice> arranged, Map<String, Column> known) {
        var rest = new LinkedHashMap<>(known);
        var answer = new ArrayList<ColumnResponse>();
        for (var column : arranged) {
            var declared = rest.remove(column.name());
            if (declared != null) {
                answer.add(new ColumnResponse(column.name(), column.width(), column.hidden() && !declared.fixed(), declared.fixed()));
            }
        }
        rest.forEach((name, column) -> answer.add(new ColumnResponse(name, null, false, column.fixed())));
        return answer;
    }
}
