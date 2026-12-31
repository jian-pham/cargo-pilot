package cargopilot.backend.gateway.adapter.web;

import cargopilot.backend.gateway.application.port.in.Access;
import cargopilot.backend.gateway.application.port.in.AccessCheck;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Lets a request go on to the routes, or answers what {@link AccessCheck} has against it. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20) // before the gateway reads a form body, so a refused caller costs little
class AccessFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(AccessFilter.class);

    private final AccessCheck access;
    private final Refusals refusals;

    AccessFilter(AccessCheck access, Refusals refusals) {
        this.access = access;
        this.refusals = refusals;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        var answer = access.of(req.getRequestURI(), req.getServletPath(), req.getHeader(HttpHeaders.AUTHORIZATION));
        if (answer instanceof Access.OfCaller known) {
            nameInLog(known.caller());
        }
        switch (answer) {
            case Access.Open open -> chain.doFilter(req, res);
            case Access.Granted granted -> chain.doFilter(req, res);
            case Access.NoSuchPath none -> refusals.write(req, res, 404, "notFound", "no such path");
            case Access.TokenRefused refused -> {
                log.debug("Token refused: {}", refused.reason());
                refusals.write(req, res, 401, "unauthenticated", "a valid access token is required");
            }
            case Access.KeysMissing missing -> refusals.applicationFailed(req, res, missing.cause());
            case Access.SessionRevoked revoked -> refusals.write(req, res, 401, "unauthenticated", "the session was revoked");
            case Access.RevocationsUnknown unknown -> {
                log.warn("Revoked sessions cannot be checked: {}", unknown.reason());
                refusals.write(req, res, 503, "unavailable", "revoked sessions cannot be checked");
            }
        }
    }

    /** For the log lines of this request. RequestLogFilter takes them away. */
    private static void nameInLog(Access.Caller caller) {
        if (caller.tenant() != null) {
            MDC.put(RequestLogFilter.TENANT, caller.tenant());
        }
        MDC.put(RequestLogFilter.USER, caller.user());
    }
}
