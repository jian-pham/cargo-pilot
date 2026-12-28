package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.config.SettingDeclarations;
import dev.cargopilot.platform.config.SettingDeclarations.Setting;
import dev.cargopilot.platform.constant.FieldUse;
import dev.cargopilot.platform.dto.OptionChange;
import dev.cargopilot.platform.dto.OptionResponse;
import dev.cargopilot.platform.dto.OptionSubjectResponse;
import dev.cargopilot.platform.entity.SettingValue;
import dev.cargopilot.platform.repository.OptionVersionRepository;
import dev.cargopilot.platform.repository.SettingValueRepository;
import dev.cargopilot.platform.service.OptionService;
import dev.cargopilot.platform.service.impl.SettingResolver.Stored;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(readOnly = true)
class OptionServiceImpl implements OptionService, CompanySettings {
    private final SettingDeclarations declared;
    private final SettingValueRepository values;
    private final PackageCheck packages;
    private final OptionPlaces places;
    private final OptionVersionRepository versions;
    private final JsonMapper json;

    OptionServiceImpl(SettingDeclarations declared, SettingValueRepository values, PackageCheck packages, OptionPlaces places,
            OptionVersionRepository versions, JsonMapper json) {
        this.declared = declared;
        this.values = values;
        this.packages = packages;
        this.places = places;
        this.versions = versions;
        this.json = json;
    }

    @Override
    public int number(String screen, String name) {
        return valuesOf(screen).get(name).asInt();
    }

    @Override
    public Set<String> requiredFields(String screen) {
        var place = declared.places().get(screen);
        if (place == null || place.fields().isEmpty()) {
            return Set.of();
        }
        var values = valuesOf(screen);
        return place.fields().keySet().stream().filter(field -> FieldUse.REQUIRED.is(values.get(FieldUse.settingOf(field)))).collect(Collectors.toSet());
    }

    private Map<String, JsonNode> valuesOf(String screen) {
        var stored = values.findByLoginIdIsNullAndPlaceIn(SettingResolver.placesOf(declared, screen)).stream()
                .map(value -> new Stored(value.getPlace(), value.getName(), false, json.readTree(value.getValue()), value.isLocked())).toList();
        return new SettingResolver(declared, stored).ofScreen(screen);
    }

    @Override
    public List<OptionSubjectResponse> list(RequestContext caller) {
        var stored = values.findByLoginIdIsNull().stream()
                .collect(Collectors.toMap(value -> key(value.getPlace(), value.getName()), value -> json.readTree(value.getValue())));
        var names = places.screens(caller.locale());
        names.keySet().removeIf(screen -> !packages.shows(caller.tenant(), screen));
        var subjects = new ArrayList<OptionSubjectResponse>();
        declared.blocks().forEach((block, settings) -> {
            var using = new LinkedHashMap<>(names);
            using.keySet().removeIf(screen -> !declared.places().get(screen).uses().contains(block));
            if (!using.isEmpty()) {
                subjects.add(new OptionSubjectResponse(SettingResolver.blockPlace(block), places.text("block." + block, caller.locale()),
                        options(SettingResolver.blockPlace(block), settings, using, stored, caller.locale())));
            }
        });
        names.forEach((screen, label) -> {
            var own = declared.places().get(screen).own();
            if (!own.isEmpty()) {
                subjects.add(new OptionSubjectResponse(screen, label, options(screen, own, Map.of(), stored, caller.locale())));
            }
        });
        return subjects;
    }

    private List<OptionResponse> options(String place, Map<String, Setting> settings, Map<String, String> screens, Map<String, JsonNode> stored, Locale locale) {
        return settings.entrySet().stream().map(entry -> {
            String name = entry.getKey();
            var setting = entry.getValue();
            return new OptionResponse(name, places.label(place, name, locale), places.help(name, locale), setting.type(), setting.choices(), setting.min(), setting.max(),
                    setting.initial(), counting(setting, stored.get(key(place, name))),
                    screens.entrySet().stream().map(screen -> new OptionResponse.OnScreen(screen.getKey(), screen.getValue(),
                            counting(setting, stored.get(key(screen.getKey(), name))))).toList());
        }).toList();
    }

    /** A value that the product does not allow any more has no effect, so it is not shown as one. */
    private static JsonNode counting(Setting setting, JsonNode value) {
        return value != null && setting.allows(value) ? value : null;
    }

    @Override
    @Transactional
    public void set(String place, String name, OptionChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        if (!settingAt(place, name, caller).allows(body.value())) {
            throw Problem.field("value", FieldError.INVALID);
        }
        var version = versions.lock();
        var value = values.findByPlaceAndNameAndLoginIdIsNull(place, name).orElseGet(() -> new SettingValue(place, name, null));
        // PostgreSQL writes jsonb its own way, so the texts of equal values differ.
        if (value.getValue() == null || !json.readTree(value.getValue()).equals(body.value())) {
            value.setValue(body.value().toString());
            values.saveAndFlush(value);
            version.next();
        }
    }

    @Override
    @Transactional
    public void reset(String place, String name, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        settingAt(place, name, caller);
        var version = versions.lock();
        values.findByPlaceAndNameAndLoginIdIsNull(place, name).ifPresent(value -> {
            values.delete(value);
            version.next();
        });
    }

    /** What nothing declares at this place, or only a screen that the company did not buy, does not exist. */
    private Setting settingAt(String place, String name, RequestContext caller) {
        return places.find(place, name, caller.tenant()).orElseThrow(() -> Problem.notFound("option", place + " " + name));
    }

    private static String key(String place, String name) {
        return place + " " + name;
    }
}
