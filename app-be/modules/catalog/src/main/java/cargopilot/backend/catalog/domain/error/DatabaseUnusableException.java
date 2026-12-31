package cargopilot.backend.catalog.domain.error;

import cargopilot.backend.catalog.domain.model.ConnectionFailure;

/** A company's database could not be opened, migrated or prepared. The words of the driver are in the cause, and only for the log. */
public class DatabaseUnusableException extends RuntimeException {
    private final ConnectionFailure reason;

    public DatabaseUnusableException(ConnectionFailure reason, Throwable cause) {
        super("the database cannot be used: " + reason, cause);
        this.reason = reason;
    }

    public ConnectionFailure reason() {
        return reason;
    }
}
