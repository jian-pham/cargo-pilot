package cargopilot.backend.catalog.application.port.out;

import cargopilot.backend.catalog.domain.model.SystemSetting;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;
import java.util.Optional;

public interface SystemSettingStore extends RecordStore<SystemSetting, Long> {
    List<SystemSetting> findByLoginId(String loginId);

    Optional<SystemSetting> findByNameAndLoginId(String name, String loginId);
}
