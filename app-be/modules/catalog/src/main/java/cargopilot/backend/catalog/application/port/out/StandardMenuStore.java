package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.MenuSetting;
import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.api.MenuKind;
import java.util.Optional;

public interface StandardMenuStore extends RecordStore<MenuSetting, Long> {
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
