package dev.cargopilot.common.history;

import dev.cargopilot.common.history.adapter.persistence.RecordRef;
import dev.cargopilot.common.persistence.BaseEntity;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import org.hibernate.Hibernate;
import org.slf4j.MDC;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Writes what users did into the database of the current company. */
@Component
public class ActivityLog {
    /** How the call ended. */
    public record Result(int status, String errorCode, long millis, String clientAddress) {}

    private final JdbcClient jdbc;

    ActivityLog(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * For something that is done to a company from outside, such as by a system administrator, whose calls are not recorded
     * by themselves. In the transaction of the work: what the company cannot see does not happen.
     *
     * @param code the one people know the record by
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void add(ActivityAction action, BaseEntity record, String code) {
        Class<?> type = Hibernate.getClass(record);
        insert(CurrentCall.get(), Instant.now(), action, new RecordRef(RecordRef.moduleOf(type), type.getSimpleName(), record.getId(), code), null);
    }

    /** The row of a call, once it is answered. */
    public void add(CurrentCall call, Instant start, Result result) {
        insert(call, start, call.action(), call.record(result.status() < 400), result);
    }

    private void insert(CurrentCall call, Instant at, ActivityAction action, RecordRef record, Result result) {
        jdbc.sql("""
                insert into common.activity_log (at, login_id, user_name, office_code, screen, api_method, api_path, trace_id,
                  module, entity, record_id, record_code, action, status, error_code, duration_ms, client_ip)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""")
                .params(OffsetDateTime.ofInstant(at.truncatedTo(ChronoUnit.MILLIS), ZoneOffset.UTC),
                        call == null ? CurrentCall.SYSTEM : call.loginId(), call == null ? null : call.userName(), call == null ? null : call.office(),
                        call == null ? null : call.screen(), call == null ? null : call.method(), call == null ? null : call.path(), MDC.get("traceId"),
                        record.module(), record.entity(), record.id(), record.code(), action.name(),
                        result == null ? null : result.status(), result == null ? null : result.errorCode(), result == null ? null : result.millis(),
                        result == null ? null : result.clientAddress())
                .update();
    }
}
