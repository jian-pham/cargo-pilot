package dev.cargopilot.gateway.adapter.web;

import dev.cargopilot.gateway.config.GatewayProperties;
import dev.cargopilot.gateway.config.TokenConfig;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Decides whether a request may go on to the routes. The application checks the token again (ADR 0008). */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20) // before the gateway reads a form body, so a refused caller costs little
public class AccessFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(AccessFilter.class);
    private static final String SCHEME = "Bearer ";

    private final GatewayProperties properties;
    private final JwtDecoder tokens;
    private final StringRedisTemplate redis;
    private final Refusals refusals;

    AccessFilter(GatewayProperties properties, JwtDecoder tokens, StringRedisTemplate redis, Refusals refusals) {
        this.properties = properties;
        this.tokens = tokens;
        this.redis = redis;
        this.refusals = refusals;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        // The path as sent, which is also what is passed on: no spelling of another path can equal an open one.
        String path = req.getRequestURI();
        if (properties.openPaths().contains(path)) {
            chain.doFilter(req, res);
            return;
        }
        // The servlet path is decoded and has its ".." resolved, so /api/../x does not pass for /api.
        if (!path.startsWith("/api/") || !req.getServletPath().startsWith("/api/")) {
            refusals.write(req, res, 404, "notFound", "no such path");
            return;
        }
        String session;
        try {
            // By the decoded path, as the application reads it. It checks the kind of token again, by the rule of the API.
            boolean system = req.getServletPath().startsWith("/api/system/");
            session = session(req.getHeader(HttpHeaders.AUTHORIZATION), system ? TokenConfig.SYSTEM_AUDIENCE : TokenConfig.AUDIENCE);
        } catch (BadJwtException e) {
            log.debug("Token refused: {}", e.getMessage());
            refusals.write(req, res, 401, "unauthenticated", "a valid access token is required");
            return;
        } catch (JwtException e) {
            // Not the token's fault: the application's public keys could not be fetched.
            refusals.applicationFailed(req, res, e);
            return;
        }
        boolean revoked;
        try {
            revoked = redis.hasKey("revoked:" + session);
        } catch (DataAccessException e) {
            log.warn("Revoked sessions cannot be checked: {}", e.getMessage());
            refusals.write(req, res, 503, "unavailable", "revoked sessions cannot be checked");
            return;
        }
        if (revoked) {
            refusals.write(req, res, 401, "unauthenticated", "the session was revoked");
            return;
        }
        chain.doFilter(req, res);
    }

    private String session(String authorization, String audience) {
        if (authorization == null || !authorization.regionMatches(true, 0, SCHEME, 0, SCHEME.length())) {
            throw new BadJwtException("no bearer token");
        }
        var token = tokens.decode(authorization.substring(SCHEME.length()).trim());
        if (!token.getAudience().equals(List.of(audience))) {
            throw new BadJwtException("a token for " + token.getAudience() + " where one for " + audience + " is needed");
        }
        // For the log lines of this request. RequestLogFilter takes them away.
        if (token.hasClaim("tenant")) {
            MDC.put(RequestLogFilter.TENANT, token.getClaimAsString("tenant"));
        }
        MDC.put(RequestLogFilter.USER, token.getSubject());
        return token.getClaimAsString("sid");
    }
}
