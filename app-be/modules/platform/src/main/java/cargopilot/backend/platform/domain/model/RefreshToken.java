package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.signin.SessionToken;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(schema = "platform")
public class RefreshToken extends SessionToken<AppUser> {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private AppUser user;

    protected RefreshToken() {}

    public RefreshToken(String tokenHash, UUID familyId, AppUser user, Instant expiresAt) {
        super(tokenHash, familyId, expiresAt);
        this.user = user;
    }

    @Override
    public AppUser getUser() {
        return user;
    }
}
