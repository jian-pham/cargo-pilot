package dev.cargopilot.platform.service.impl;

import dev.cargopilot.platform.entity.SettingValue;
import dev.cargopilot.platform.repository.SettingValueRepository;
import dev.cargopilot.platform.service.ShortcutService;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
@Transactional(readOnly = true)
class ShortcutServiceImpl implements ShortcutService {
    private static final String SHORTCUTS = "shortcuts";

    private final SettingValueRepository values;
    private final JsonMapper json;

    ShortcutServiceImpl(SettingValueRepository values, JsonMapper json) {
        this.values = values;
        this.json = json;
    }

    @Override
    public Map<String, String> of(String loginId) {
        return stored(loginId).map(this::read).orElse(Map.of());
    }

    @Override
    @Transactional
    public void keep(String loginId, Map<String, String> shortcuts) {
        var stored = stored(loginId);
        if (stored.map(this::read).orElse(Map.of()).equals(shortcuts)) {
            return;
        }
        if (shortcuts.isEmpty()) {
            stored.ifPresent(values::delete);
            return;
        }
        var own = stored.orElseGet(() -> new SettingValue(SettingResolver.GENERAL, SHORTCUTS, loginId));
        own.setValue(json.writeValueAsString(shortcuts));
        values.saveAndFlush(own);
    }

    private Optional<SettingValue> stored(String loginId) {
        return values.findByPlaceAndNameAndLoginId(SettingResolver.GENERAL, SHORTCUTS, loginId);
    }

    private Map<String, String> read(SettingValue value) {
        return json.readValue(value.getValue(), new TypeReference<>() {});
    }
}
