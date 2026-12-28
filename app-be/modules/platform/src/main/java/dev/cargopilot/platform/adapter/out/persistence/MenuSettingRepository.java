package dev.cargopilot.platform.adapter.out.persistence;

import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.application.port.out.MenuSettingStore;
import dev.cargopilot.platform.domain.model.MenuSetting;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface MenuSettingRepository extends JpaRepository<MenuSetting, Long>, MenuSettingStore {
    @Override
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
