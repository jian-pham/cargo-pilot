package cargopilot.backend.common.outbox.adapter.messaging;

import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import java.util.concurrent.TimeoutException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Takes committed events to the broker, in every company's database. An event is marked sent only when the broker confirms
 * it and a queue took it. A crash in between sends it again: delivery is at least once and the consumer drops repeats by event id.
 */
@Component
public class OutboxRelay {
    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    public static final int BATCH = 50;

    private final JdbcClient jdbc;
    private final EventPublisher publisher;
    private final TransactionTemplate tx;
    private final TenantRegistry tenants;

    OutboxRelay(JdbcClient jdbc, EventPublisher publisher, TransactionTemplate tx, TenantRegistry tenants) {
        this.jdbc = jdbc;
        this.publisher = publisher;
        this.tx = tx;
        this.tenants = tenants;
    }

    @Scheduled(fixedDelayString = "${cargopilot.outbox.poll-delay}")
    void relay() {
        for (String tenant : tenants.available()) {
            try {
                TenantContext.call(tenant, () -> tx.execute(status -> relayBatch(tenant)));
            } catch (RuntimeException e) {
                log.warn("Outbox of {} not relayed, will retry: {}", tenant, e.getMessage());
            }
        }
    }

    private int relayBatch(String tenant) {
        var events = jdbc.sql("""
                select id, type, payload::text as payload, trace_id, attempts from common.outbox_event
                where sent_at is null and next_attempt_at <= now() order by next_attempt_at limit ? for update skip locked""")
                .param(BATCH).query(OutboxEvent.class).list();
        for (OutboxEvent event : events) {
            try {
                String problem = publisher.publish(tenant, event);
                if (problem == null) {
                    jdbc.sql("update common.outbox_event set sent_at = now() where id = ?").param(event.id()).update();
                } else {
                    postpone(tenant, event, problem);
                }
            } catch (TimeoutException e) {
                postpone(tenant, event, "no confirm from the broker");
                break;
            } catch (AmqpException e) {
                // The broker is away. What it has confirmed stays marked, the rest waits for the next run.
                log.warn("Outbox of {} stopped at event {}, trace {}, will retry: {}", tenant, event.id(), event.traceId(), e.getMessage());
                break;
            }
        }
        return events.size();
    }

    /** Waits 1 s, 2 s, 4 s and so on, up to about 4 minutes, and never gives up. */
    private void postpone(String tenant, OutboxEvent event, String problem) {
        jdbc.sql("""
                update common.outbox_event set attempts = attempts + 1,
                  next_attempt_at = clock_timestamp() + interval '1 second' * power(2, least(attempts, 8)) where id = ?""")
                .param(event.id()).update();
        log.warn("Event {} {} of {} not delivered, attempt {}, trace {}, will retry: {}",
                event.type(), event.id(), tenant, event.attempts() + 1, event.traceId(), problem);
    }
}
