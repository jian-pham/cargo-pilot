package dev.cargopilot.platform.application.service.option;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.logic.LogicOptionView;
import dev.cargopilot.common.logic.LogicOptions;
import dev.cargopilot.common.logic.port.CompanyLogic;
import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.common.settings.CompanySettings;
import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.application.dto.option.OptionChange;
import dev.cargopilot.platform.application.dto.option.OptionFile.Entry;
import dev.cargopilot.platform.application.dto.option.OptionResponse;
import dev.cargopilot.platform.application.dto.option.OptionSubjectResponse;
import dev.cargopilot.platform.application.port.in.OptionService;
import dev.cargopilot.platform.application.port.out.OptionVersionStore;
import dev.cargopilot.platform.application.port.out.SettingValueStore;
import dev.cargopilot.platform.application.service.option.SettingResolver.Stored;
import dev.cargopilot.platform.domain.model.FieldUse;
import dev.cargopilot.platform.domain.model.SettingDeclarations;
import dev.cargopilot.platform.domain.model.SettingDeclarations.Setting;
import dev.cargopilot.platform.domain.model.SettingType;
import dev.cargopilot.platform.domain.model.SettingValue;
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
    private final SettingValueStore values;
    private final PackageCheck packages;
    private final OptionPlaces places;
    private final OptionValues optionValues;
    private final OptionVersionStore versions;
    private final JsonMapper json;
    private final LogicOptions logicOptions;
    private final CompanyLogic companyLogic;

    OptionServiceImpl(SettingDeclarations declared, SettingValueStore values, PackageCheck packages, OptionPlaces places,
            OptionValues optionValues, OptionVersionStore versions, JsonMapper json, LogicOptions logicOptions, CompanyLogic companyLogic) {
        this.declared = declared;
        this.values = values;
        this.packages = packages;
        this.places = places;
        this.optionValues = optionValues;
        this.versions = versions;
        this.json = json;
        this.logicOptions = logicOptions;
        this.companyLogic = companyLogic;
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
        return new SettingResolver(declared, stored(values.findByLoginIdIsNullAndPlaceIn(SettingResolver.placesOf(declared, screen)))).ofScreen(screen);
    }

    private List<Stored> stored(List<SettingValue> company) {
        return company.stream().map(value -> new Stored(value.getPlace(), value.getName(), false, json.readTree(value.getValue()), value.isLocked())).toList();
    }

    @Override
    public List<OptionSubjectResponse> list(RequestContext caller) {
        var company = new SettingResolver(declared, stored(values.findByLoginIdIsNull()));
        var stored = company.stored().stream().collect(Collectors.toMap(value -> key(value.place(), value.name()), value -> value));
        var names = places.screens(caller.locale());
        names.keySet().removeIf(screen -> !packages.shows(caller.tenant(), screen));
        var subjects = new ArrayList<OptionSubjectResponse>();
        declared.blocks().forEach((block, settings) -> {
            var using = new LinkedHashMap<>(names);
            using.keySet().removeIf(screen -> !declared.places().get(screen).uses().contains(block));
            if (!using.isEmpty()) {
                subjects.add(new OptionSubjectResponse(SettingResolver.blockPlace(block), places.text("block." + block, caller.locale()),
                        options(SettingResolver.blockPlace(block), settings, using, stored, company, caller.locale())));
            }
        });
        names.forEach((screen, label) -> {
            var settable = declared.places().get(screen).settable();
            if (!settable.isEmpty()) {
                subjects.add(new OptionSubjectResponse(screen, label, options(screen, settable, Map.of(), stored, company, caller.locale())));
            }
        });
        return subjects;
    }

    @Override
    public List<LogicOptionView> logic(RequestContext caller) {
        var names = places.programs(caller.locale());
        names.keySet().removeIf(program -> !packages.shows(caller.tenant(), program));
        return logicOptions.show(companyLogic.chosen(caller.tenant()), names, caller.locale());
    }

    private List<OptionResponse> options(String place, Map<String, Setting> settings, Map<String, String> screens, Map<String, Stored> stored,
            SettingResolver company, Locale locale) {
        return settings.entrySet().stream().map(entry -> {
            String name = entry.getKey();
            var setting = entry.getValue();
            var own = counting(place, setting, stored.get(key(place, name)));
            boolean columns = setting.type() == SettingType.COLUMNS;
            return new OptionResponse(name, places.label(place, name, company, locale), places.help(name, locale), setting.type(), setting.choices(),
                    setting.min(), setting.max(), initial(place, name, setting), shown(place, setting, own),
                    screens.entrySet().stream().map(screen -> new OptionResponse.OnScreen(screen.getKey(), screen.getValue(),
                            shown(screen.getKey(), setting, counting(screen.getKey(), setting, stored.get(key(screen.getKey(), name)))))).toList(),
                    columns ? own != null && own.locked() : null, columns ? places.columns(place, company, locale) : null);
        }).toList();
    }

    private JsonNode initial(String place, String name, Setting setting) {
        return switch (setting.type()) {
            case COLUMNS -> json.valueToTree(optionValues.allColumns(place, null));
            case LABEL -> json.valueToTree(places.ourNames(place, name));
            default -> setting.initial();
        };
    }

    private JsonNode shown(String place, Setting setting, Entry own) {
        if (own == null) {
            return null;
        }
        return setting.type() == SettingType.COLUMNS ? json.valueToTree(optionValues.allColumns(place, own.value())) : own.value();
    }

    /** What the product does not allow any more has no effect, so it is not shown as a value. */
    private Entry counting(String place, Setting setting, Stored stored) {
        return stored == null ? null : optionValues.read(place, setting, stored.value(), stored.locked()).counts();
    }

    @Override
    @Transactional
    public void set(String place, String name, OptionChange body, RequestContext caller) {
        packages.requireSaving(caller.tenant());
        var setting = settingAt(place, name, caller);
        var wanted = optionValues.accepted(place, setting, body.value(), body.locked());
        var version = versions.lock();
        var value = values.findByPlaceAndNameAndLoginIdIsNull(place, name).orElseGet(() -> new SettingValue(place, name, null));
        if (optionValues.write(setting, wanted, value)) {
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
