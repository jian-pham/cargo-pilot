package cargopilot.backend.gateway.adapter.redis;

import cargopilot.backend.gateway.application.port.out.RevokedSessions;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/** The application writes a key for each session that it ends. */
@Component
class RedisRevokedSessions implements RevokedSessions {
    private final StringRedisTemplate redis;

    RedisRevokedSessions(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public boolean contains(String session) {
        try {
            return redis.hasKey("revoked:" + session);
        } catch (DataAccessException e) {
            throw new Unavailable(e.getMessage(), e);
        }
    }
}
