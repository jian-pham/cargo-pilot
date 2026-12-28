package dev.cargopilot.platform.application.service.signin;

import dev.cargopilot.platform.api.RevocationService;
import dev.cargopilot.platform.application.port.out.RevokedSessions;
import dev.cargopilot.platform.config.TokenProperties;
import java.util.Collection;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
class RevocationServiceImpl implements RevocationService {
    private final RevokedSessions revoked;
    private final TokenProperties properties;

    RevocationServiceImpl(RevokedSessions revoked, TokenProperties properties) {
        this.revoked = revoked;
        this.properties = properties;
    }

    /** Kept as long as an access token lives. After that none of the session is left. */
    @Override
    public void revoke(Collection<UUID> sessions) {
        revoked.add(sessions, properties.accessTtl());
    }
}
