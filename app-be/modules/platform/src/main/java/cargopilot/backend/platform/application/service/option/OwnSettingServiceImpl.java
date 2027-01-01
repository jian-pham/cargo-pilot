package cargopilot.backend.platform.application.service.option;

import cargopilot.backend.common.settings.OwnSettings;
import cargopilot.backend.platform.application.port.in.OwnSettingService;
import cargopilot.backend.platform.application.port.out.SettingValueStore;
import cargopilot.backend.platform.application.service.option.util.SettingResolver;
import cargopilot.backend.platform.domain.model.SettingValue;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(readOnly = true)
class OwnSettingServiceImpl implements OwnSettingService {
    private static final String SHORTCUTS = "shortcuts";
    private static final String ANIMATIONS = "animations";

    private final SettingValueStore values;
    private final JsonMapper json;

    OwnSettingServiceImpl(SettingValueStore values, JsonMapper json) {
        this.values = values;
        this.json = json;
    }

    @Override
    public OwnSettings of(String loginId) {
        // One query: each page asks for it.
        var stored = values.findByPlaceAndLoginId(SettingResolver.GENERAL, loginId).stream().collect(Collectors.toMap(SettingValue::getName, Function.identity()));
        return new OwnSettings(read(Optional.ofNullable(stored.get(SHORTCUTS)), new TypeReference<>() {}, Map.of()),
                read(Optional.ofNullable(stored.get(ANIMATIONS)), new TypeReference<>() {}, true));
    }

    @Override
    @Transactional
    public void keepShortcuts(String loginId, Map<String, String> shortcuts) {
        keep(loginId, SHORTCUTS, shortcuts, new TypeReference<>() {}, Map.of());
    }

    @Override
    @Transactional
    public void keepAnimations(String loginId, boolean animations) {
        keep(loginId, ANIMATIONS, animations, new TypeReference<>() {}, true);
    }

    /** Saving what is there already is no change, and what the product has leaves nothing stored. */
    private <T> void keep(String loginId, String name, T wanted, TypeReference<T> type, T ofProduct) {
        var stored = stored(loginId, name);
        if (read(stored, type, ofProduct).equals(wanted)) {
            return;
        }
        if (wanted.equals(ofProduct)) {
            stored.ifPresent(values::delete);
            return;
        }
        var own = stored.orElseGet(() -> new SettingValue(SettingResolver.GENERAL, name, loginId));
        own.setValue(json.writeValueAsString(wanted));
        values.saveAndFlush(own);
    }

    private Optional<SettingValue> stored(String loginId, String name) {
        return values.findByPlaceAndNameAndLoginId(SettingResolver.GENERAL, name, loginId);
    }

    private <T> T read(Optional<SettingValue> stored, TypeReference<T> type, T ofProduct) {
        return stored.map(value -> json.readValue(value.getValue(), type)).orElse(ofProduct);
    }
}
