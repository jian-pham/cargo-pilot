package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.ActivityAction;
import cargopilot.backend.common.history.ActivityLog;
import cargopilot.backend.common.history.CurrentCall;
import cargopilot.backend.common.history.RecordRef;
import cargopilot.backend.common.persistence.BaseEntity;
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

@Component
class JdbcActivityLog implements ActivityLog {
    private final JdbcClient jdbc;

    JdbcActivityLog(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void add(ActivityAction action, BaseEntity record, String code) {
        Class<?> type = Hibernate.getClass(record);
        insert(CurrentCall.get(), Instant.now(), action, new RecordRef(RecordRef.moduleOf(type), type.getSimpleName(), record.getId(), code), null);
    }

    @Override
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
