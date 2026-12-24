package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.MenuSetting;
import dev.cargopilot.platform.api.MenuKind;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** What the standard menu changes. Not called MenuSettingRepository: platform has one of that name for a company. */
public interface StandardMenuRepository extends JpaRepository<MenuSetting, Long> {
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
