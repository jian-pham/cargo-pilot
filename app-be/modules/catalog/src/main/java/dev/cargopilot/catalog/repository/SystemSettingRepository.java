package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.SystemSetting;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SystemSettingRepository extends JpaRepository<SystemSetting, Long> {
    List<SystemSetting> findByLoginId(String loginId);

    Optional<SystemSetting> findByNameAndLoginId(String name, String loginId);
}
