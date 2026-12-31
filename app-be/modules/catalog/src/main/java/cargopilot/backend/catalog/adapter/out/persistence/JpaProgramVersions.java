package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.ProgramVersions;
import cargopilot.backend.catalog.domain.model.Program;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

@Component
class JpaProgramVersions implements ProgramVersions {
    @PersistenceContext(unitName = "catalog")
    private EntityManager entities;

    @Override
    public void increase(Program program) {
        entities.lock(program, LockModeType.PESSIMISTIC_FORCE_INCREMENT);
    }
}
