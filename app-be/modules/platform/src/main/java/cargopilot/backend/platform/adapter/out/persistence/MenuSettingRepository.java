package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.application.port.out.MenuSettingStore;
import cargopilot.backend.platform.domain.model.MenuSetting;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface MenuSettingRepository extends JpaRepository<MenuSetting, Long>, MenuSettingStore {
    @Override
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
