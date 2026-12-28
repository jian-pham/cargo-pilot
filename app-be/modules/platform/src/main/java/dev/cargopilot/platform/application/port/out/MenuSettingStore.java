package dev.cargopilot.platform.application.port.out;

import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.domain.model.MenuSetting;
import java.util.Optional;

public interface MenuSettingStore extends RecordStore<MenuSetting, Long> {
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
