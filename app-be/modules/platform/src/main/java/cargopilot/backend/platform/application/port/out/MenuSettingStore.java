package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.domain.model.MenuSetting;
import java.util.Optional;

public interface MenuSettingStore extends RecordStore<MenuSetting, Long> {
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
