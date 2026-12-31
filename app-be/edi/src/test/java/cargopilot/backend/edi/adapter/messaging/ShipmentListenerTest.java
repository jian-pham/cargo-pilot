package cargopilot.backend.edi.adapter.messaging;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.util.TestPropertyValues;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import tools.jackson.databind.json.JsonMapper;

/** The outbox may deliver an event more than once (ADR 0004). */
class ShipmentListenerTest {
    private static final byte[] BODY = "{\"shipmentNo\":\"S-1\"}".getBytes(StandardCharsets.UTF_8);

    @TempDir
    Path directory;

    private final String event = UUID.randomUUID().toString();
    private AnnotationConfigApplicationContext context;
    private ShipmentListener listener;

    @BeforeEach
    void start() {
        context = new AnnotationConfigApplicationContext();
        TestPropertyValues.of("cargopilot.edi.output-directory=" + directory).applyTo(context);
        context.registerBean(JsonMapper.class, () -> new JsonMapper());
        context.scan("cargopilot.backend.edi.adapter", "cargopilot.backend.edi.application");
        context.refresh();
        listener = context.getBean(ShipmentListener.class);
    }

    @AfterEach
    void stop() {
        context.close();
    }

    private List<String> waitingForThePartner() throws IOException {
        try (var files = Files.list(directory.resolve("acme"))) {
            return files.map(file -> file.getFileName().toString()).toList();
        }
    }

    @Test
    void aRepeatedEventMakesOneFile() throws IOException {
        listener.onShipmentConfirmed(BODY, event, "acme");
        listener.onShipmentConfirmed(BODY, event, "acme");
        assertThat(waitingForThePartner()).containsExactly(event + ".txt");
    }

    @Test
    void aRepeatedEventIsNotSentAgainAfterThePartnerTookTheFile() throws IOException {
        listener.onShipmentConfirmed(BODY, event, "acme");
        Files.delete(directory.resolve("acme").resolve(event + ".txt"));
        listener.onShipmentConfirmed(BODY, event, "acme");
        assertThat(waitingForThePartner()).isEmpty();
    }
}
