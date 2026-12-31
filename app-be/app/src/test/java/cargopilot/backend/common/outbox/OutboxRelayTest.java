package cargopilot.backend.common.outbox;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.RunningApplication;
import cargopilot.backend.common.outbox.adapter.messaging.EventPublisher;
import cargopilot.backend.common.outbox.adapter.messaging.OutboxRelay;
import cargopilot.backend.common.tenancy.TenantContext;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import java.util.function.BooleanSupplier;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.slf4j.MDC;
import org.springframework.amqp.core.AmqpAdmin;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.rabbit.connection.CachingConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.rabbitmq.RabbitMQContainer;

/** The scheduled relay of the running application against a real broker (ADR 0004). The broker is there for this class only. */
@ExtendWith(OutputCaptureExtension.class)
class OutboxRelayTest extends RunningApplication {
    private static final Duration PATIENCE = Duration.ofSeconds(30);
    private static final String NO_BROKER = "broker.invalid:5672";
    private static final String TRACE = "4bf92f3577b34da6a3ce929d0e0e4736";

    private static final RabbitMQContainer BROKER = new RabbitMQContainer("rabbitmq:4-management-alpine")
            .withAdminUser("cargopilot").withAdminPassword("cargopilot")
            .withEnv("RABBITMQ_SERVER_ADDITIONAL_ERL_ARGS", "+S 2:2");

    /** New names for each test: nothing is declared for them until the test does it. */
    private final String heard = "test.heard." + UUID.randomUUID();
    private final String unheard = "test.unheard." + UUID.randomUUID();

    @Autowired
    Outbox outbox;

    @Autowired
    CachingConnectionFactory connections;

    @Autowired
    RabbitTemplate rabbit;

    @Autowired
    AmqpAdmin admin;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    TransactionTemplate tx;

    @BeforeAll
    static void startBroker() {
        BROKER.start();
    }

    @AfterAll
    static void stopBroker() {
        BROKER.stop();
    }

    @BeforeEach
    void connect() {
        useBroker(BROKER.getHost() + ":" + BROKER.getAmqpPort());
    }

    @AfterEach
    void disconnect() {
        useBroker(NO_BROKER);
        TenantContext.call("acme", () -> jdbc.sql("delete from common.outbox_event").update());
    }

    private void useBroker(String address) {
        connections.setAddresses(address);
        connections.resetConnection();
    }

    private void listenTo(String type) {
        admin.declareQueue(new Queue(type, true));
        admin.declareBinding(new Binding(type, Binding.DestinationType.QUEUE, EventPublisher.EXCHANGE, type, null));
    }

    private void add(String type, int count) {
        MDC.put("traceId", TRACE);
        try {
            TenantContext.call("acme", () -> tx.execute(status -> {
                for (int i = 0; i < count; i++) {
                    outbox.add(type, Map.of("number", i));
                }
                return null;
            }));
        } finally {
            MDC.remove("traceId");
        }
    }

    private int sent(String type) {
        return TenantContext.call("acme", () -> jdbc.sql("select count(*) from common.outbox_event where type = ? and sent_at is not null")
                .param(type).query(Integer.class).single());
    }

    private static void await(BooleanSupplier condition) throws InterruptedException {
        long end = System.nanoTime() + PATIENCE.toNanos();
        while (!condition.getAsBoolean() && System.nanoTime() < end) {
            Thread.sleep(100);
        }
        assertThat(condition.getAsBoolean()).isTrue();
    }

    @Test
    void anEventNoQueueTakesStaysUntilAQueueExists(CapturedOutput log) throws Exception {
        listenTo(heard);
        add(unheard, 1);
        add(heard, 1);
        await(() -> sent(heard) == 1);
        // The relay takes the oldest first, so it has tried this one.
        assertThat(sent(unheard)).isZero();
        assertThat(log.getOut().lines()).anyMatch(line -> line.contains("WARN") && line.contains(unheard) && line.contains("trace " + TRACE));

        listenTo(unheard);
        await(() -> sent(unheard) == 1);
        var message = rabbit.receive(unheard, 5000);
        assertThat(message).isNotNull();
        assertThat(new String(message.getBody(), StandardCharsets.UTF_8)).isEqualTo("{\"number\": 0}");
        assertThat(message.getMessageProperties().getHeaders()).containsEntry("tenant", "acme").containsEntry("type", unheard);
    }

    @Test
    void aFullBatchThatNoQueueTakesDoesNotHoldUpTheRest() throws Exception {
        listenTo(heard);
        add(unheard, OutboxRelay.BATCH);
        add(heard, 1);
        await(() -> sent(heard) == 1);
        assertThat(sent(unheard)).isZero();
    }

    @Test
    void anEventWrittenWhileTheBrokerIsAwayIsSentWhenItReturns(CapturedOutput log) throws Exception {
        listenTo(heard);
        useBroker(NO_BROKER);
        add(heard, 1);
        await(() -> log.getOut().contains("Outbox of acme"));
        assertThat(sent(heard)).isZero();
        connect();
        await(() -> sent(heard) == 1);
    }
}
