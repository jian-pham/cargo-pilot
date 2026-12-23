package dev.cargopilot.catalog.config;

import java.sql.SQLException;

/** One line that says why a database could not be used. Drivers name hosts and users in it, never a password. */
public final class FailureReason {
    private static final int MAX_LENGTH = 500;

    private FailureReason() {}

    public static String of(Throwable failure) {
        String reason = failure.getMessage();
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            // The deepest one is what the server or the network said; those above it only wrap it.
            if (cause instanceof SQLException && cause.getMessage() != null) {
                reason = cause.getMessage();
            }
        }
        if (reason == null) {
            reason = failure.getClass().getSimpleName();
        }
        String line = reason.strip().lines().findFirst().orElse("");
        return line.length() <= MAX_LENGTH ? line : line.substring(0, MAX_LENGTH);
    }
}
