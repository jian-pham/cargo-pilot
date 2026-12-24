package dev.cargopilot.catalog.service.impl;

import dev.cargopilot.catalog.entity.Program;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Component;

/**
 * The names of a program are part of the menu, so they are changed on two screens. A program therefore gets a new version when only
 * its names changed: whoever read the old ones is told.
 */
@Component
class ProgramVersions {
    @PersistenceContext(unitName = "catalog")
    private EntityManager entities;

    void increase(Program program) {
        entities.lock(program, LockModeType.PESSIMISTIC_FORCE_INCREMENT);
    }
}
