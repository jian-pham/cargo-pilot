package cargopilot.backend.common.history;

import cargopilot.backend.common.persistence.BaseEntity;
import java.time.Instant;

/** Writes what users did into the database of the current company. */
public interface ActivityLog {
    /** How the call ended. */
    record Result(int status, String errorCode, long millis, String clientAddress) {}

    /**
     * For something that is done to a company from outside, such as by a system administrator, whose calls are not recorded
     * by themselves. In the transaction of the work: what the company cannot see does not happen.
     *
     * @param code the one people know the record by
     */
    void add(ActivityAction action, BaseEntity record, String code);

    /** The row of a call, once it is answered. */
    void add(CurrentCall call, Instant start, Result result);
}
