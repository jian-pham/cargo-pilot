package dev.cargopilot.catalog.adapter.out.persistence;

import dev.cargopilot.catalog.application.port.out.SystemSettingStore;
import dev.cargopilot.catalog.domain.model.SystemSetting;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface SystemSettingRepository extends JpaRepository<SystemSetting, Long>, SystemSettingStore {
    @Override
    List<SystemSetting> findByLoginId(String loginId);

    @Override
    Optional<SystemSetting> findByNameAndLoginId(String name, String loginId);
}
