package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.MenuGroupStore;
import cargopilot.backend.platform.domain.model.MenuGroup;
import org.springframework.data.jpa.repository.JpaRepository;

interface MenuGroupRepository extends JpaRepository<MenuGroup, Long>, MenuGroupStore {}
