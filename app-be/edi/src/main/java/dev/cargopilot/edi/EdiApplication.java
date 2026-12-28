package dev.cargopilot.edi;

import java.util.Map;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class EdiApplication {
    public static final String QUEUE = "edi.outbound";
    static final String DEAD_LETTERS = "edi.outbound.dead";

    public static void main(String[] args) {
        SpringApplication.run(EdiApplication.class, args);
    }

    /** The exchange is shared with the main application; both sides declare it, so either may start first. */
    @Bean
    TopicExchange events() {
        return new TopicExchange("cargopilot.events");
    }

    @Bean
    Queue outbound() {
        return QueueBuilder.durable(QUEUE)
                .withArguments(Map.of("x-dead-letter-exchange", "", "x-dead-letter-routing-key", DEAD_LETTERS)).build();
    }

    @Bean
    Queue deadLetters() {
        return QueueBuilder.durable(DEAD_LETTERS).build();
    }

    @Bean
    Binding shipmentConfirmed(Queue outbound, TopicExchange events) {
        return BindingBuilder.bind(outbound).to(events).with("shipment.confirmed");
    }
}
