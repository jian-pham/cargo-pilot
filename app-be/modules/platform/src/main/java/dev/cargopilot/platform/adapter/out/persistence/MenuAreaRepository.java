package dev.cargopilot.platform.adapter.out.persistence;

import dev.cargopilot.platform.application.port.out.MenuAreaStore;
import dev.cargopilot.platform.domain.model.MenuArea;
import org.springframework.data.jpa.repository.JpaRepository;

interface MenuAreaRepository extends JpaRepository<MenuArea, Long>, MenuAreaStore {}
