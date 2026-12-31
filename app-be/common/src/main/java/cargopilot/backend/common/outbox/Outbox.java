package cargopilot.backend.common.outbox;

/** Records an event in the caller's own transaction: both are committed, or neither is. */
public interface Outbox {
    void add(String type, Object payload);
}
