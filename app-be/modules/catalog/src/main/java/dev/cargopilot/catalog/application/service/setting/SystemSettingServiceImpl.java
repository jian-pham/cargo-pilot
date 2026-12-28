package dev.cargopilot.catalog.application.service.setting;

import dev.cargopilot.catalog.application.port.in.SystemSettingService;
import dev.cargopilot.catalog.application.port.out.SystemSettingStore;
import dev.cargopilot.catalog.application.service.administrator.AdministratorServiceImpl;
import dev.cargopilot.catalog.domain.model.SystemSetting;
import dev.cargopilot.common.settings.OwnSettings;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(transactionManager = AdministratorServiceImpl.CATALOG, readOnly = true)
class SystemSettingServiceImpl implements SystemSettingService {
    private static final String SHORTCUTS = "shortcuts";
    private static final String ANIMATIONS = "animations";

    private final SystemSettingStore values;
    private final JsonMapper json;

    SystemSettingServiceImpl(SystemSettingStore values, JsonMapper json) {
        this.values = values;
        this.json = json;
    }

    @Override
    public OwnSettings of(String loginId) {
        // One query: each page asks for it.
        var stored = values.findByLoginId(loginId).stream().collect(Collectors.toMap(SystemSetting::getName, Function.identity()));
        return new OwnSettings(read(Optional.ofNullable(stored.get(SHORTCUTS)), new TypeReference<>() {}, Map.of()),
                read(Optional.ofNullable(stored.get(ANIMATIONS)), new TypeReference<>() {}, true));
    }

    @Override
    @Transactional(AdministratorServiceImpl.CATALOG)
    public void keepShortcuts(String loginId, Map<String, String> shortcuts) {
        keep(loginId, SHORTCUTS, shortcuts, new TypeReference<>() {}, Map.of());
    }

    @Override
    @Transactional(AdministratorServiceImpl.CATALOG)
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
        var own = stored.orElseGet(() -> new SystemSetting(name, loginId));
        own.setValue(json.writeValueAsString(wanted));
        values.saveAndFlush(own);
    }

    private Optional<SystemSetting> stored(String loginId, String name) {
        return values.findByNameAndLoginId(name, loginId);
    }

    private <T> T read(Optional<SystemSetting> stored, TypeReference<T> type, T ofProduct) {
        return stored.map(value -> json.readValue(value.getValue(), type)).orElse(ofProduct);
    }
}
