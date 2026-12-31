package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.platform.application.port.out.MenuAreaStore;
import cargopilot.backend.platform.domain.model.MenuArea;
import org.springframework.data.jpa.repository.JpaRepository;

interface MenuAreaRepository extends JpaRepository<MenuArea, Long>, MenuAreaStore {}
