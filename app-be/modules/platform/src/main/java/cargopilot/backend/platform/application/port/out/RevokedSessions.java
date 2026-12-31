package cargopilot.backend.platform.application.port.out;

import java.time.Duration;
import java.util.Collection;
import java.util.UUID;

/** The sessions whose access tokens the gateway refuses. */
public interface RevokedSessions {
    /** Returns when the gateway knows them. Refused as unavailable when it could not be told. */
    void add(Collection<UUID> sessions, Duration kept);
}
