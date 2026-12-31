package cargopilot.backend.platform.adapter.out.redis;

import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.platform.application.port.out.RevokedSessions;
import java.time.Duration;
import java.util.Collection;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

@Component
class RedisRevokedSessions implements RevokedSessions {
    private static final Logger log = LoggerFactory.getLogger(RedisRevokedSessions.class);

    /** The gateway looks for the same key. */
    private static final String KEY = "revoked:";

    private final StringRedisTemplate redis;

    RedisRevokedSessions(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public void add(Collection<UUID> sessions, Duration kept) {
        try {
            sessions.forEach(session -> redis.opsForValue().set(KEY + session, "1", kept));
        } catch (DataAccessException e) {
            log.warn("Revoked sessions cannot be stored: {}", e.getMessage());
            throw Problem.of(CommonError.UNAVAILABLE, "the session cannot be renewed any more, but its access token works until it expires");
        }
    }
}
