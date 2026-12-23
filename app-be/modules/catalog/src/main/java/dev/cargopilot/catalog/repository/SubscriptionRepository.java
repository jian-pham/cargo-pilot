package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {}
