package dev.cargopilot.platform.adapter.out.persistence;

import dev.cargopilot.platform.application.port.out.MenuGroupStore;
import dev.cargopilot.platform.domain.model.MenuGroup;
import org.springframework.data.jpa.repository.JpaRepository;

interface MenuGroupRepository extends JpaRepository<MenuGroup, Long>, MenuGroupStore {}
