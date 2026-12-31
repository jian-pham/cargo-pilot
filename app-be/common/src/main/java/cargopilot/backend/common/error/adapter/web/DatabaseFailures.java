package cargopilot.backend.common.error.adapter.web;

import cargopilot.backend.common.tenancy.TenantUnavailableException;
import java.sql.SQLException;
import org.springframework.dao.DataIntegrityViolationException;

/** Tells apart what a database answers, by its SQLSTATE. */
final class DatabaseFailures {
    private DatabaseFailures() {}

    /** SQLSTATE class 22: the value itself is impossible, such as a NUL character in a text. Nothing conflicts. */
    static boolean isImpossibleValue(DataIntegrityViolationException e) {
        return e.getMostSpecificCause() instanceof SQLException sql && String.valueOf(sql.getSQLState()).startsWith("22");
    }

    /**
     * The connection broke while the request was using it. The rollback then fails as well, on the pool's closed
     * connection, and replaces the first failure with one that has no SQLSTATE, only this message. Without a transaction there is
     * also no wrapper of Spring around a connection that nobody could get.
     */
    static boolean isConnectionLost(Throwable failure) {
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (cause instanceof TenantUnavailableException) {
                return true;
            }
            // SQLSTATE 08: the network broke it. 57P: the server ended it.
            if (cause instanceof SQLException sql
                    && (String.valueOf(sql.getSQLState()).matches("08.*|57P.*") || "Connection is closed".equals(sql.getMessage()))) {
                return true;
            }
        }
        return false;
    }
}
