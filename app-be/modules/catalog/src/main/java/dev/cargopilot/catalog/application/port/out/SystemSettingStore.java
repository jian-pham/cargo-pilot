package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.domain.model.SystemSetting;
import dev.cargopilot.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface SystemSettingStore extends RecordStore<SystemSetting, Long> {
    List<SystemSetting> findByLoginId(String loginId);

    Optional<SystemSetting> findByNameAndLoginId(String name, String loginId);
}
