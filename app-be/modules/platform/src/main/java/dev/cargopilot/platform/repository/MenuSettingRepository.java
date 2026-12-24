package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.entity.MenuSetting;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MenuSettingRepository extends JpaRepository<MenuSetting, Long> {
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
