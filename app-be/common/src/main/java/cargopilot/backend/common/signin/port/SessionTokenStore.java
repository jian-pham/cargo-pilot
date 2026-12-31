package cargopilot.backend.common.signin.port;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.signin.SessionToken;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SessionTokenStore<T extends SessionToken<?>> extends RecordStore<T, Long> {
    /** Locks the row, so of two callers with one token the second sees it spent. */
    Optional<T> findForUpdate(String hash);

    Optional<Long> findOwner(String hash);

    /** Every session whose last access token may still live, also a revoked one. */
    List<UUID> findFamiliesOf(long user);

    /** Bypasses the auditing listener, so it names the author. */
    void revokeFamily(UUID family, String author);

    void revokeFamiliesOf(long user, String author);
}
