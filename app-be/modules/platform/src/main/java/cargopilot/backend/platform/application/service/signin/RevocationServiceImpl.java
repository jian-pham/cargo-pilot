package cargopilot.backend.platform.application.service.signin;

import cargopilot.backend.platform.api.RevocationService;
import cargopilot.backend.platform.application.port.out.RevokedSessions;
import cargopilot.backend.platform.config.TokenProperties;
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
