package dev.cargopilot.common.outbox;

import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

/** Records an event in the caller's own transaction: both are committed, or neither is. */
@Component
public class Outbox {
    private final JdbcClient jdbc;
    private final JsonMapper json;

    Outbox(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void add(String type, Object payload) {
        jdbc.sql("insert into common.outbox_event (id, type, payload, trace_id) values (?, ?, ?::jsonb, ?)")
                .params(UUID.randomUUID(), type, json.writeValueAsString(payload), MDC.get("traceId")).update();
    }
}
