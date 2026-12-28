package dev.cargopilot.catalog.application.port.out;

import dev.cargopilot.catalog.application.dto.tenant.DatabaseConnection;
import dev.cargopilot.catalog.domain.model.ConnectionFailure;
import java.util.Optional;

/** Tries a connection that is not stored, changes nothing there, and closes it. */
public interface ConnectionCheck {
    /** Empty when it works. Activating creates a schema for each module, so the right to do that is asked for as well. */
    Optional<ConnectionFailure> failureOf(DatabaseConnection wanted);
}
