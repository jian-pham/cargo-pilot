package dev.cargopilot.common.outbox.adapter.messaging;

import dev.cargopilot.common.outbox.Outbox;
import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.port.TenantRegistry;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Publishes committed events. An event is marked sent only when the broker confirms it and a queue took it. A crash
 * in between sends it again: delivery is at least once and the consumer drops repeats by event id.
 */
@Configuration
public class OutboxRelay {
    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    public static final String EXCHANGE = "cargopilot.events";
    public static final int BATCH = 50;

    private record Event(UUID id, String type, String payload, String traceId, int attempts) {}

    private final JdbcClient jdbc;
    private final RabbitTemplate rabbit;
    private final TransactionTemplate tx;
    private final TenantRegistry tenants;

    OutboxRelay(JdbcClient jdbc, RabbitTemplate rabbit, TransactionTemplate tx, TenantRegistry tenants) {
        this.jdbc = jdbc;
        this.rabbit = rabbit;
        this.tx = tx;
        this.tenants = tenants;
    }

    @Bean
    static TopicExchange events() {
        return new TopicExchange(EXCHANGE);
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
                .param(BATCH).query(Event.class).list();
        for (Event event : events) {
            try {
                String problem = publish(tenant, event);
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

    /** Returns null when a queue has the event, otherwise what went wrong. */
    private String publish(String tenant, Event event) throws TimeoutException {
        var confirm = new CorrelationData(event.id().toString());
        rabbit.send(EXCHANGE, event.type(), MessageBuilder.withBody(event.payload().getBytes(StandardCharsets.UTF_8))
                .setContentType("application/json").setDeliveryMode(MessageDeliveryMode.PERSISTENT)
                .setMessageId(event.id().toString()).setHeader("tenant", tenant).setHeader("type", event.type())
                .build(), confirm);
        try {
            var answer = confirm.getFuture().get(5, TimeUnit.SECONDS);
            if (!answer.ack()) {
                return "refused by the broker: " + answer.reason();
            }
            // The broker also confirms an event it drops because no queue wants it. It returns that one first.
            var returned = confirm.getReturned();
            return returned == null ? null : "no queue takes it: " + returned.getReplyText();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        } catch (ExecutionException e) {
            throw new IllegalStateException("no confirm for event " + event.id(), e);
        }
    }

    /** Waits 1 s, 2 s, 4 s and so on, up to about 4 minutes, and never gives up. */
    private void postpone(String tenant, Event event, String problem) {
        jdbc.sql("""
                update common.outbox_event set attempts = attempts + 1,
                  next_attempt_at = clock_timestamp() + interval '1 second' * power(2, least(attempts, 8)) where id = ?""")
                .param(event.id()).update();
        log.warn("Event {} {} of {} not delivered, attempt {}, trace {}, will retry: {}",
                event.type(), event.id(), tenant, event.attempts() + 1, event.traceId(), problem);
    }
}
