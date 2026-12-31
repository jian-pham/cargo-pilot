package cargopilot.backend.common.outbox.adapter.messaging;

import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Component;

/** Sends one event to the broker and waits for its answer. */
@Component
public class EventPublisher {
    public static final String EXCHANGE = "cargopilot.events";

    private final RabbitTemplate rabbit;

    EventPublisher(RabbitTemplate rabbit) {
        this.rabbit = rabbit;
    }

    @Bean
    static TopicExchange events() {
        return new TopicExchange(EXCHANGE);
    }

    /** Returns null when a queue has the event, otherwise what went wrong. */
    String publish(String tenant, OutboxEvent event) throws TimeoutException {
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
}
