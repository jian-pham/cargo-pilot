package cargopilot.backend.edi.application.port.out;

import java.io.IOException;
import java.util.UUID;
import java.util.function.Supplier;

/** Where partners pick up their messages. */
public interface PartnerMailbox {
    /**
     * A message appears complete or not at all.
     *
     * @param message only asked for when it is needed
     * @return false when the event was delivered before, also when the partner has taken the message since
     */
    boolean deliverOnce(UUID eventId, String tenant, Supplier<String> message) throws IOException;
}
