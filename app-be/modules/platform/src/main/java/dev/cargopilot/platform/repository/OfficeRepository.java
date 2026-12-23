package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.Office;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OfficeRepository extends JpaRepository<Office, Long> {
    Optional<Office> findByCode(String code);
}
