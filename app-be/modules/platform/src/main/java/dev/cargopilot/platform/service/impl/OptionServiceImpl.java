package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.FieldError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.config.SettingDeclarations;
import dev.cargopilot.platform.config.SettingDeclarations.Setting;
import dev.cargopilot.platform.dto.OptionChange;
import dev.cargopilot.platform.dto.OptionResponse;
import dev.cargopilot.platform.dto.OptionSubjectResponse;
import dev.cargopilot.platform.entity.Program;
import dev.cargopilot.platform.entity.SettingValue;
import dev.cargopilot.platform.repository.ProgramRepository;
import dev.cargopilot.platform.repository.SettingValueRepository;
import dev.cargopilot.platform.service.OptionService;
import dev.cargopilot.platform.service.impl.SettingResolver.Stored;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(readOnly = true)
class OptionServiceImpl implements OptionService, CompanySettings {
    private final SettingDeclarations declared;
    private final SettingValueRepository values;
    private final ProgramRepository programs;
    private final PackageCheck packages;
    private final MessageSource texts;
    private final JsonMapper json;

    OptionServiceImpl(SettingDeclarations declared, SettingValueRepository values, ProgramRepository programs, PackageCheck packages, MessageSource texts,
            JsonMapper json) {
        this.declared = declared;
        this.values = values;
        this.programs = programs;
        this.packages = packages;
        this.texts = texts;
        this.json = json;
    }

    @Override
    public int number(String screen, String name) {
        var stored = values.findByLoginIdIsNullAndPlaceIn(SettingResolver.placesOf(declared, screen)).stream()
                .map(value -> new Stored(value.getPlace(), value.getName(), false, json.readTree(value.getValue()), value.isLocked())).toList();
        return new SettingResolver(declared, stored).ofScreen(screen).get(name).asInt();
    }

    @Override
    public List<OptionSubjectResponse> list(RequestContext caller) {
        var stored = values.findByLoginIdIsNull().stream()
                .collect(Collectors.toMap(value -> key(value.getPlace(), value.getName()), value -> json.readTree(value.getValue())));
        var screens = programs.findByCodeInOrderByCode(declared.places().keySet()).stream()
                .filter(program -> packages.shows(caller.tenant(), program.getCode())).toList();
        var subjects = new ArrayList<OptionSubjectResponse>();
        declared.blocks().forEach((block, settings) -> {
            var using = screens.stream().filter(screen -> declared.places().get(screen.getCode()).uses().contains(block)).toList();
            if (!using.isEmpty()) {
                subjects.add(new OptionSubjectResponse(SettingResolver.blockPlace(block), text("block." + block, caller.locale()),
                        options(SettingResolver.blockPlace(block), settings, using, stored, caller.locale())));
            }
        });
        for (var screen : screens) {
            var own = declared.places().get(screen.getCode()).values();
            if (!own.isEmpty()) {
                subjects.add(new OptionSubjectResponse(screen.getCode(), screen.nameIn(caller.locale()),
                        options(screen.getCode(), own, List.of(), stored, caller.locale())));
            }
        }
        return subjects;
    }

    private List<OptionResponse> options(String place, Map<String, Setting> settings, List<Program> screens, Map<String, JsonNode> stored, Locale locale) {
        return settings.entrySet().stream().map(entry -> {
            String name = entry.getKey();
            var setting = entry.getValue();
            return new OptionResponse(name, text(name, locale), text(name + ".help", locale), setting.type(), setting.choices(), setting.min(), setting.max(),
                    setting.initial(), counting(setting, stored.get(key(place, name))),
                    screens.stream().map(screen -> new OptionResponse.OnScreen(screen.getCode(), screen.nameIn(locale),
                            counting(setting, stored.get(key(screen.getCode(), name))))).toList());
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
        var value = values.findByPlaceAndNameAndLoginIdIsNull(place, name).orElseGet(() -> new SettingValue(place, name, null));
        // PostgreSQL writes jsonb its own way, so the texts of equal values differ.
        if (value.getValue() == null || !json.readTree(value.getValue()).equals(body.value())) {
            value.setValue(body.value().toString());
            values.saveAndFlush(value);
        }
    }

    @Override
    @Transactional
    public void reset(String place, String name, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        settingAt(place, name, caller);
        values.findByPlaceAndNameAndLoginIdIsNull(place, name).ifPresent(values::delete);
    }

    /** What nothing declares at this place, or only a screen that the company did not buy, does not exist. */
    private Setting settingAt(String place, String name, RequestContext caller) {
        Setting found = null;
        var screen = declared.places().get(place);
        if (screen != null && packages.shows(caller.tenant(), place)) {
            found = screen.uses().stream().map(block -> declared.blocks().get(block).get(name)).filter(setting -> setting != null).findFirst()
                    .orElse(screen.values().get(name));
        } else if (place.startsWith(SettingResolver.BLOCK)) {
            found = declared.blocks().getOrDefault(place.substring(SettingResolver.BLOCK.length()), Map.of()).get(name);
        }
        if (found == null) {
            throw Problem.notFound("option", place + " " + name);
        }
        return found;
    }

    private String text(String name, Locale locale) {
        return texts.getMessage("setting." + name, null, locale);
    }

    private static String key(String place, String name) {
        return place + " " + name;
    }
}
