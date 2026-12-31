package cargopilot.backend.edi.adapter.messaging;

import cargopilot.backend.edi.application.port.in.ShipmentMessages;
import java.io.IOException;
import java.util.UUID;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

@Component
class ShipmentListener {
    private final ShipmentMessages messages;

    ShipmentListener(ShipmentMessages messages) {
        this.messages = messages;
    }

    @RabbitListener(queues = Queues.OUTBOUND)
    void onShipmentConfirmed(@Payload byte[] body, @Header(AmqpHeaders.MESSAGE_ID) String messageId, @Header("tenant") String tenant)
            throws IOException {
        messages.send(UUID.fromString(messageId), tenant, body);
    }
}
