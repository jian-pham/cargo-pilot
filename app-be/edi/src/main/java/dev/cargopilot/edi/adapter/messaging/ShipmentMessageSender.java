package dev.cargopilot.edi.adapter.messaging;

import dev.cargopilot.edi.EdiApplication;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.support.AmqpHeaders;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Turns a confirmed shipment into one message file in the partner's pick-up directory. The file is named by
 * event id and appears complete or not at all. The partner takes the file away, so each handled event also leaves an
 * empty file in {@code .handled}, outside the partner's directory: a repeated delivery finds it and sends nothing twice.
 */
@Component
class ShipmentMessageSender {
    private static final Logger log = LoggerFactory.getLogger(ShipmentMessageSender.class);

    private final Path directory;
    private final JsonMapper json;

    ShipmentMessageSender(@Value("${cargopilot.edi.output-directory}") Path directory, JsonMapper json) {
        this.directory = directory;
        this.json = json;
    }

    @RabbitListener(queues = EdiApplication.QUEUE)
    void onShipmentConfirmed(@Payload byte[] body, @Header(AmqpHeaders.MESSAGE_ID) String messageId, @Header("tenant") String tenant)
            throws IOException {
        UUID eventId = UUID.fromString(messageId);
        if (!tenant.matches("[a-z0-9-]+")) {
            throw new IllegalArgumentException("bad tenant header");
        }
        Path folder = Files.createDirectories(directory.resolve(tenant));
        Path target = folder.resolve(eventId + ".txt");
        Path handled = Files.createDirectories(directory.resolve(".handled").resolve(tenant)).resolve(eventId.toString());
        if (Files.exists(handled) || Files.exists(target)) {
            log.info("Event {} was already sent, skipped", eventId);
            return;
        }
        Path partial = Files.createTempFile(folder, "partial-", ".tmp");
        Files.writeString(partial, render(eventId, json.readTree(body)), StandardCharsets.UTF_8);
        try {
            Files.move(partial, target, StandardCopyOption.ATOMIC_MOVE);
        } catch (AtomicMoveNotSupportedException e) {
            Files.move(partial, target);
        }
        // Last: a crash before this line can repeat a message, but never lose one.
        Files.createFile(handled);
        log.info("Sent shipment message {} for {}", eventId, tenant);
    }

    /** A simplified, own-design segment format; a real carrier profile replaces this method. */
    static String render(UUID eventId, JsonNode s) {
        return String.join("\n",
                "HDR|SHIPMENT|" + eventId,
                "REF|" + text(s, "shipmentNo") + "|" + text(s, "houseBlNo") + "|" + text(s, "masterBlNo"),
                "PTY|SHIPPER|" + text(s, "shipperName"),
                "PTY|CONSIGNEE|" + text(s, "consigneeName"),
                "TRN|" + text(s, "vessel") + "|" + text(s, "voyage"),
                "LOC|" + text(s, "polCode") + "|" + text(s, "etd"),
                "LOC|" + text(s, "podCode") + "|" + text(s, "eta"),
                "END|6", "");
    }

    /** Field text must not be able to start a new field or segment. */
    private static String text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isMissingNode() || value.isNull() ? "" : value.asString().replaceAll("[|\\r\\n]", " ");
    }
}
