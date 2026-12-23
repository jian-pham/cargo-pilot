package dev.cargopilot.platform.service;

import java.util.Collection;
import java.util.UUID;

/** Stops the access tokens already issued for a session, by telling the gateway (ADR 0008). */
public interface RevocationService {
    /** Returns when the gateway refuses the sessions. Refused as unavailable when it could not be told. */
    void revoke(Collection<UUID> sessions);
}
