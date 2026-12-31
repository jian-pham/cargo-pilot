package cargopilot.backend.edi.application.port.in;

import java.io.IOException;
import java.util.UUID;

/** What a partner is told about shipments. */
public interface ShipmentMessages {
    /**
     * Turns a confirmed shipment into one message for the partner. A repeated event sends nothing twice.
     *
     * @param shipment as JSON
     */
    void send(UUID eventId, String tenant, byte[] shipment) throws IOException;
}
