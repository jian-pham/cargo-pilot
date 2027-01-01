package cargopilot.backend.platform.application.service.option.util;

import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.option.OptionFile.Entry;
import cargopilot.backend.platform.application.dto.option.OptionResponse;
import cargopilot.backend.platform.application.dto.option.OptionSubjectResponse;
import cargopilot.backend.platform.application.service.option.util.SettingResolver.Stored;
import cargopilot.backend.platform.domain.model.Setting;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import cargopilot.backend.platform.domain.model.SettingType;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Everything that a company can set, by subject, with what it has set. */
@Component
public class OptionSubjects {
    /** What the company stored, and the language of the reader. */
    private record Page(SettingResolver company, Map<OptionKey, Stored> stored, Locale locale) {}

    private final SettingDeclarations declared;
    private final OptionPlaces places;
    private final OptionValues optionValues;
    private final ColumnValues columnValues;
    private final PackageCheck packages;
    private final JsonMapper json;

    OptionSubjects(SettingDeclarations declared, OptionPlaces places, OptionValues optionValues, ColumnValues columnValues, PackageCheck packages, JsonMapper json) {
        this.declared = declared;
        this.places = places;
        this.optionValues = optionValues;
        this.columnValues = columnValues;
        this.packages = packages;
        this.json = json;
    }

    public List<OptionSubjectResponse> of(SettingResolver company, RequestContext caller) {
        var page = new Page(company, company.stored().stream().collect(Collectors.toMap(value -> new OptionKey(value.place(), value.name()), Function.identity())), caller.locale());
        var names = places.screens(caller.locale());
        names.keySet().removeIf(screen -> !packages.shows(caller.tenant(), screen));
        var subjects = new ArrayList<OptionSubjectResponse>();
        declared.blocks().forEach((block, settings) -> {
            var using = new LinkedHashMap<>(names);
            using.keySet().removeIf(screen -> !declared.places().get(screen).uses().contains(block));
            if (!using.isEmpty()) {
                String place = SettingResolver.blockPlace(block);
                subjects.add(new OptionSubjectResponse(place, places.blockLabel(place, page.locale()), options(place, settings, using, page)));
            }
        });
        names.forEach((screen, label) -> {
            var settable = declared.places().get(screen).settable();
            if (!settable.isEmpty()) {
                subjects.add(new OptionSubjectResponse(screen, label, options(screen, settable, Map.of(), page)));
            }
        });
        return subjects;
    }

    /** @param screens the names of those that follow the place, by code */
    private List<OptionResponse> options(String place, Map<String, Setting> settings, Map<String, String> screens, Page page) {
        return settings.entrySet().stream().map(entry -> option(place, entry.getKey(), entry.getValue(), screens, page)).toList();
    }

    private OptionResponse option(String place, String name, Setting setting, Map<String, String> screens, Page page) {
        var own = counting(place, name, setting, page);
        var onScreens = screens.entrySet().stream().map(screen -> new OptionResponse.OnScreen(screen.getKey(), screen.getValue(),
                shown(screen.getKey(), setting, counting(screen.getKey(), name, setting, page)))).toList();
        boolean columns = setting.type() == SettingType.COLUMNS;
        return new OptionResponse(name, places.label(place, name, page.company(), page.locale()), places.help(name, page.locale()), setting.type(), setting.choices(),
                setting.min(), setting.max(), initial(place, name, setting), shown(place, setting, own), onScreens,
                columns ? own != null && own.locked() : null, columns ? places.columns(place, page.company(), page.locale()) : null);
    }

    private JsonNode initial(String place, String name, Setting setting) {
        return switch (setting.type()) {
            case COLUMNS -> json.valueToTree(columnValues.all(place, null));
            case LABEL -> json.valueToTree(places.ourNames(place, name));
            default -> setting.initial();
        };
    }

    private JsonNode shown(String place, Setting setting, Entry own) {
        if (own == null) {
            return null;
        }
        return setting.type() == SettingType.COLUMNS ? json.valueToTree(columnValues.all(place, own.value())) : own.value();
    }

    /** What the product does not allow any more has no effect, so it is not shown as a value. */
    private Entry counting(String place, String name, Setting setting, Page page) {
        var stored = page.stored().get(new OptionKey(place, name));
        return stored == null ? null : optionValues.read(place, setting, stored.value(), stored.locked()).counts();
    }
}
