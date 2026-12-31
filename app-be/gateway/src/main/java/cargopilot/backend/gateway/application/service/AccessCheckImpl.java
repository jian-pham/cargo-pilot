package cargopilot.backend.gateway.application.service;

import cargopilot.backend.gateway.application.port.in.Access;
import cargopilot.backend.gateway.application.port.in.AccessCheck;
import cargopilot.backend.gateway.application.port.out.AccessTokens;
import cargopilot.backend.gateway.application.port.out.RevokedSessions;
import cargopilot.backend.gateway.config.GatewayProperties;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
class AccessCheckImpl implements AccessCheck {
    private static final String SCHEME = "Bearer ";

    private final GatewayProperties properties;
    private final AccessTokens tokens;
    private final RevokedSessions revoked;

    AccessCheckImpl(GatewayProperties properties, AccessTokens tokens, RevokedSessions revoked) {
        this.properties = properties;
        this.tokens = tokens;
        this.revoked = revoked;
    }

    @Override
    public Access of(String path, String decodedPath, String authorization) {
        // The path as sent: no spelling of another path can equal an open one.
        if (properties.openPaths().contains(path)) {
            return new Access.Open();
        }
        // In the decoded path ".." is resolved, so /api/../x does not pass for /api.
        if (!path.startsWith("/api/") || !decodedPath.startsWith("/api/")) {
            return new Access.NoSuchPath();
        }
        try {
            return withToken(token(authorization, audienceOf(decodedPath)));
        } catch (AccessTokens.Refused e) {
            return new Access.TokenRefused(e.getMessage());
        } catch (AccessTokens.KeysMissing e) {
            return new Access.KeysMissing(e.failure());
        }
    }

    /** By the decoded path, as the application reads it. It checks the kind of token again, by the rule of the API. */
    private static String audienceOf(String decodedPath) {
        return decodedPath.startsWith("/api/system/") ? AccessTokens.SYSTEM_AUDIENCE : AccessTokens.AUDIENCE;
    }

    private AccessTokens.Token token(String authorization, String audience) {
        if (authorization == null || !authorization.regionMatches(true, 0, SCHEME, 0, SCHEME.length())) {
            throw new AccessTokens.Refused("no bearer token", null);
        }
        var token = tokens.read(authorization.substring(SCHEME.length()).trim());
        if (!token.audience().equals(List.of(audience))) {
            throw new AccessTokens.Refused("a token for " + token.audience() + " where one for " + audience + " is needed", null);
        }
        return token;
    }

    private Access withToken(AccessTokens.Token token) {
        var caller = new Access.Caller(token.tenant(), token.user());
        try {
            return revoked.contains(token.session()) ? new Access.SessionRevoked(caller) : new Access.Granted(caller);
        } catch (RevokedSessions.Unavailable e) {
            return new Access.RevocationsUnknown(caller, e.getMessage());
        }
    }
}
