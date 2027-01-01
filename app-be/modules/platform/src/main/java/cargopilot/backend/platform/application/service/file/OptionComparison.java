package cargopilot.backend.platform.application.service.file;

import cargopilot.backend.common.web.RequestContext;
import cargopilot.backend.platform.application.dto.option.OptionDifference;
import cargopilot.backend.platform.application.dto.option.OptionDifferences;
import cargopilot.backend.platform.application.dto.option.OptionFile.Entry;
import cargopilot.backend.platform.application.port.out.OptionVersionStore;
import cargopilot.backend.platform.application.service.option.util.OptionKey;
import cargopilot.backend.platform.application.service.option.util.OptionPlaces;
import cargopilot.backend.platform.application.service.option.util.SettingResolver.Stored;
import cargopilot.backend.platform.application.service.option.util.SettingResolver;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import cargopilot.backend.platform.domain.model.SettingType;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/** Shows the administrator what a file would change. */
@Component
class OptionComparison {
    private final SettingDeclarations declared;
    private final OptionPlaces places;
    private final OptionFileWriter files;
    private final OptionVersionStore versions;

    OptionComparison(SettingDeclarations declared, OptionPlaces places, OptionFileWriter files, OptionVersionStore versions) {
        this.declared = declared;
        this.places = places;
        this.files = files;
        this.versions = versions;
    }

    OptionDifferences with(WantedOptions wanted, RequestContext caller) {
        var screens = places.screens(caller.locale());
        var now = files.now(caller.tenant());
        var company = new SettingResolver(declared, now.entrySet().stream()
                .map(one -> new Stored(one.getKey().place(), one.getKey().name(), false, one.getValue().value(), one.getValue().locked())).toList());
        var differences = wanted.differingFrom(now).stream()
                .map(key -> difference(key, now.get(key), wanted.values().get(key), screens, company, caller.locale())).toList();
        return new OptionDifferences(versions.current().getNumber(), differences, List.copyOf(wanted.wrong().keySet()));
    }

    private OptionDifference difference(OptionKey key, Entry had, Entry then, Map<String, String> screens, SettingResolver company, Locale locale) {
        var type = places.find(key.place(), key.name()).orElseThrow().type();
        boolean columns = type == SettingType.COLUMNS;
        String label = key.place().startsWith(SettingResolver.BLOCK) ? places.blockLabel(key.place(), locale) : screens.get(key.place());
        return new OptionDifference(key.place(), label, key.name(), places.label(key.place(), key.name(), company, locale),
                type, valueOf(had), valueOf(then), columns ? isLocked(had) : null, columns ? isLocked(then) : null,
                columns ? places.columns(key.place(), company, locale) : null);
    }

    private static JsonNode valueOf(Entry entry) {
        return entry == null ? null : entry.value();
    }

    private static boolean isLocked(Entry entry) {
        return entry != null && entry.locked();
    }
}
