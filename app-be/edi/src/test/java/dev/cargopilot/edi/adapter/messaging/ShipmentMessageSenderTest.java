package dev.cargopilot.edi.adapter.messaging;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

/** The outbox may deliver an event more than once (ADR 0004). */
class ShipmentMessageSenderTest {
    private static final byte[] BODY = "{\"shipmentNo\":\"S-1\"}".getBytes(StandardCharsets.UTF_8);

    @TempDir
    Path directory;

    private final String event = UUID.randomUUID().toString();
    private ShipmentMessageSender sender;

    @BeforeEach
    void start() {
        sender = new ShipmentMessageSender(directory, new JsonMapper());
    }

    private List<String> waitingForThePartner() throws IOException {
        try (var files = Files.list(directory.resolve("acme"))) {
            return files.map(file -> file.getFileName().toString()).toList();
        }
    }

    @Test
    void aRepeatedEventMakesOneFile() throws IOException {
        sender.onShipmentConfirmed(BODY, event, "acme");
        sender.onShipmentConfirmed(BODY, event, "acme");
        assertThat(waitingForThePartner()).containsExactly(event + ".txt");
    }

    @Test
    void aRepeatedEventIsNotSentAgainAfterThePartnerTookTheFile() throws IOException {
        sender.onShipmentConfirmed(BODY, event, "acme");
        Files.delete(directory.resolve("acme").resolve(event + ".txt"));
        sender.onShipmentConfirmed(BODY, event, "acme");
        assertThat(waitingForThePartner()).isEmpty();
    }
}
