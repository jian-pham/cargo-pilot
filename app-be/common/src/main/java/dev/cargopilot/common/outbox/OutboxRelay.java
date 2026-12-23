package dev.cargopilot.common.outbox;

import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.TenantProperties;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
 * Publishes committed events. An event is marked sent only after the broker confirms it, so a crash in
 * between sends it again: delivery is at least once and the consumer drops repeats by event id.
 */
@Configuration
class OutboxRelay {
    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    static final String EXCHANGE = "cargopilot.events";
    private static final int BATCH = 50;

    private record Event(UUID id, String type, String payload) {}

    private final JdbcClient jdbc;
    private final RabbitTemplate rabbit;
    private final TransactionTemplate tx;
    private final TenantProperties tenants;

    OutboxRelay(JdbcClient jdbc, RabbitTemplate rabbit, TransactionTemplate tx, TenantProperties tenants) {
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
        for (String tenant : tenants.tenants().keySet()) {
            try {
                TenantContext.call(tenant, () -> tx.execute(status -> relayBatch(tenant)));
            } catch (RuntimeException e) {
                log.warn("Outbox of {} not relayed, will retry: {}", tenant, e.getMessage());
            }
        }
    }

    private int relayBatch(String tenant) {
        var events = jdbc.sql("""
                select id, type, payload::text as payload from common.outbox_event
                where sent_at is null order by created_at limit ? for update skip locked""")
                .param(BATCH).query(Event.class).list();
        for (Event event : events) {
            var confirm = new CorrelationData(event.id().toString());
            rabbit.send(EXCHANGE, event.type(), MessageBuilder.withBody(event.payload().getBytes(StandardCharsets.UTF_8))
                    .setContentType("application/json").setDeliveryMode(MessageDeliveryMode.PERSISTENT)
                    .setMessageId(event.id().toString()).setHeader("tenant", tenant).setHeader("type", event.type())
                    .build(), confirm);
            try {
                if (!confirm.getFuture().get(5, TimeUnit.SECONDS).ack()) {
                    throw new IllegalStateException("broker refused event " + event.id());
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(e);
            } catch (java.util.concurrent.ExecutionException | java.util.concurrent.TimeoutException e) {
                throw new IllegalStateException("no confirm for event " + event.id(), e);
            }
            jdbc.sql("update common.outbox_event set sent_at = now() where id = ?").param(event.id()).update();
        }
        return events.size();
    }
}
