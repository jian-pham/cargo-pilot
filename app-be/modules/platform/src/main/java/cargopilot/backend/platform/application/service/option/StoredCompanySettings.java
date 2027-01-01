package cargopilot.backend.platform.application.service.option;

import cargopilot.backend.common.settings.CompanySettings;
import cargopilot.backend.platform.application.port.out.SettingValueStore;
import cargopilot.backend.platform.application.service.option.util.SettingResolver.Stored;
import cargopilot.backend.platform.application.service.option.util.SettingResolver;
import cargopilot.backend.platform.domain.model.FieldUse;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** For the services of every module, whoever calls them. */
@Component
@Transactional(readOnly = true)
class StoredCompanySettings implements CompanySettings {
    private final SettingDeclarations declared;
    private final SettingValueStore values;
    private final JsonMapper json;

    StoredCompanySettings(SettingDeclarations declared, SettingValueStore values, JsonMapper json) {
        this.declared = declared;
        this.values = values;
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
        return new SettingResolver(declared, Stored.of(values.findByLoginIdIsNullAndPlaceIn(SettingResolver.placesOf(declared, screen)), json)).ofScreen(screen);
    }
}
