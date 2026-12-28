package dev.cargopilot.catalog.application.service.program;

import dev.cargopilot.catalog.domain.model.Program;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/** The buttons of a program are rows of their own. It gets a new version when only they changed: whoever read the old ones is told. */
@Component
class ProgramVersions {
    @PersistenceContext(unitName = "catalog")
    private EntityManager entities;

    void increase(Program program) {
        entities.lock(program, LockModeType.PESSIMISTIC_FORCE_INCREMENT);
    }
}
