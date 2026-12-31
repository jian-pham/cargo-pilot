package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.signin.SessionToken;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(schema = "catalog")
public class SystemRefreshToken extends SessionToken<SystemAccount> {
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private SystemAccount user;

    protected SystemRefreshToken() {}

    public SystemRefreshToken(String tokenHash, UUID familyId, SystemAccount user, Instant expiresAt) {
        super(tokenHash, familyId, expiresAt);
        this.user = user;
    }

    @Override
    public SystemAccount getUser() {
        return user;
    }
}
