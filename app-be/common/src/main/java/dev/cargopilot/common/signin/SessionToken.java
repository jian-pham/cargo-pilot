package dev.cargopilot.common.signin;

import dev.cargopilot.common.history.NotInHistory;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.signin.port.SessionTokenStore;
import jakarta.persistence.MappedSuperclass;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.Formula;

/**
 * A refresh token: one link of a session. The session is the family, every token that came from the same sign-in.
 * The entity adds the account as {@code user}, lazily, so that locking a token does not join and lock it too.
 */
@NotInHistory
@MappedSuperclass
public abstract class SessionToken<A extends Account> extends BaseEntity {
    private String tokenHash;
    private UUID familyId;
    private Instant expiresAt;
    private Instant spentAt;
    private boolean revoked;

    @Formula("(expires_at <= now())")
    private boolean expired;

    protected SessionToken() {}

    protected SessionToken(String tokenHash, UUID familyId, Instant expiresAt) {
        this.tokenHash = tokenHash;
        this.familyId = familyId;
        this.expiresAt = expiresAt;
    }

    public abstract A getUser();

    UUID getFamilyId() {
        return familyId;
    }

    boolean isSpent() {
        return spentAt != null;
    }

    boolean isUsable() {
        return !revoked && !expired;
    }

    /** Only for a token read with SessionTokenStore.findForUpdate. */
    void spend() {
        spentAt = Instant.now();
    }
}
