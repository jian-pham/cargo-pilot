package cargopilot.backend.edi.application.service;

import cargopilot.backend.edi.application.port.in.ShipmentMessages;
import cargopilot.backend.edi.application.port.out.PartnerMailbox;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
class ShipmentMessagesImpl implements ShipmentMessages {
    private static final Logger log = LoggerFactory.getLogger(ShipmentMessagesImpl.class);

    private final PartnerMailbox mailbox;
    private final JsonMapper json;

    ShipmentMessagesImpl(PartnerMailbox mailbox, JsonMapper json) {
        this.mailbox = mailbox;
        this.json = json;
    }

    @Override
    public void send(UUID eventId, String tenant, byte[] shipment) throws IOException {
        if (!tenant.matches("[a-z0-9-]+")) {
            throw new IllegalArgumentException("bad tenant header");
        }
        if (mailbox.deliverOnce(eventId, tenant, () -> render(eventId, json.readTree(shipment)))) {
            log.info("Sent shipment message {} for {}", eventId, tenant);
        } else {
            log.info("Event {} was already sent, skipped", eventId);
        }
    }

    /** A simplified, own-design segment format; a real carrier profile replaces this method. */
    private static String render(UUID eventId, JsonNode s) {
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
