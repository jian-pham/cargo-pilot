package dev.cargopilot.platform.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.Formula;

/** One link of a session. The session is the family: every token that came from the same sign-in. */
@Entity
@Table(schema = "platform")
public class RefreshToken extends BaseEntity {
    private String tokenHash;
    private UUID familyId;

    // Lazy, so that locking a token does not join and lock its user too.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private AppUser user;

    private Instant expiresAt;
    private Instant spentAt;
    private boolean revoked;

    @Formula("(expires_at <= now())")
    private boolean expired;

    protected RefreshToken() {}

    public RefreshToken(String tokenHash, UUID familyId, AppUser user, Instant expiresAt) {
        this.tokenHash = tokenHash;
        this.familyId = familyId;
        this.user = user;
        this.expiresAt = expiresAt;
    }

    public UUID getFamilyId() {
        return familyId;
    }

    public AppUser getUser() {
        return user;
    }

    public boolean isSpent() {
        return spentAt != null;
    }

    public boolean isUsable() {
        return !revoked && !expired;
    }

    /** Only for a token read with RefreshTokenRepository.findForUpdate. */
    public void spend() {
        spentAt = Instant.now();
    }
}
