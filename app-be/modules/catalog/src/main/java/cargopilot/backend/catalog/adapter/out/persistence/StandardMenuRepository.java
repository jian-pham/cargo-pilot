package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.StandardMenuStore;
import cargopilot.backend.catalog.domain.model.MenuSetting;
import cargopilot.backend.platform.api.MenuKind;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** What the standard menu changes. Not called MenuSettingRepository: platform has one of that name for a company. */
interface StandardMenuRepository extends JpaRepository<MenuSetting, Long>, StandardMenuStore {
    @Override
    Optional<MenuSetting> findByKindAndCode(MenuKind kind, String code);
}
