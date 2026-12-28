package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.MenuSetting;
import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.platform.api.MenuKind;
import java.util.Optional;

public interface StandardMenuStore extends RecordStore<MenuSetting, Long> {
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
