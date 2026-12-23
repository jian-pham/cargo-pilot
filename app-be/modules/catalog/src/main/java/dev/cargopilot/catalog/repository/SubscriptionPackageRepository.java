package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.SubscriptionPackage;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionPackageRepository extends JpaRepository<SubscriptionPackage, Long> {
    Optional<SubscriptionPackage> findByCode(String code);
}
