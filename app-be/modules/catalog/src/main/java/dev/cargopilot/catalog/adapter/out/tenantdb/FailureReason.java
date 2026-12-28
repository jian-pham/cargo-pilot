package dev.cargopilot.catalog.adapter.out.tenantdb;

import dev.cargopilot.catalog.domain.model.ConnectionFailure;
import java.sql.SQLException;
import java.sql.SQLTransientConnectionException;

/** Why a database could not be used: one line for the log, and one of a few reasons for people. */
public final class FailureReason {
    private static final int MAX_LENGTH = 500;

    private FailureReason() {}

    /** Read from the SQLSTATE, which does not depend on the language or the version of the server. */
    public static ConnectionFailure kindOf(Throwable failure) {
        var kind = ConnectionFailure.OTHER;
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (cause instanceof SQLException sql) {
                String state = String.valueOf(sql.getSQLState());
                if (state.startsWith("28")) {
                    return ConnectionFailure.SIGN_IN_REFUSED;
                } else if (state.equals("3D000")) {
                    return ConnectionFailure.DATABASE_MISSING;
                } else if (state.equals("42501")) {
                    return ConnectionFailure.NO_RIGHT_TO_CREATE;
                } else if (state.startsWith("08") || sql instanceof SQLTransientConnectionException) {
                    // Not final: the pool reports a timeout, and what lies below it may say more.
                    kind = ConnectionFailure.NOT_REACHABLE;
                }
            }
        }
        return kind;
    }

    /** For the log only. Drivers name hosts and users in it, never a password. */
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
