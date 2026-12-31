package cargopilot.backend.common.outbox.adapter.messaging;

import java.util.UUID;

/** A row of the outbox that waits to be sent. */
record OutboxEvent(UUID id, String type, String payload, String traceId, int attempts) {}
