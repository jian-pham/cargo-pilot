package dev.cargopilot.platform.application.service.signin;

import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.Problem;
import dev.cargopilot.platform.api.RevocationService;
import dev.cargopilot.platform.config.TokenProperties;
import java.util.Collection;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

@Service
class RevocationServiceImpl implements RevocationService {
    private static final Logger log = LoggerFactory.getLogger(RevocationServiceImpl.class);

    /** The gateway looks for the same key. */
    private static final String KEY = "revoked:";

    private final StringRedisTemplate redis;
    private final TokenProperties properties;

    RevocationServiceImpl(StringRedisTemplate redis, TokenProperties properties) {
        this.redis = redis;
        this.properties = properties;
    }

    /** Kept as long as an access token lives. After that none of the session is left. */
    @Override
    public void revoke(Collection<UUID> sessions) {
        try {
            sessions.forEach(session -> redis.opsForValue().set(KEY + session, "1", properties.accessTtl()));
        } catch (DataAccessException e) {
            log.warn("Revoked sessions cannot be stored: {}", e.getMessage());
            throw Problem.of(CommonError.UNAVAILABLE, "the session cannot be renewed any more, but its access token works until it expires");
        }
    }
}
