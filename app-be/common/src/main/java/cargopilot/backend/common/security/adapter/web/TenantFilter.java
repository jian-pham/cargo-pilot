package cargopilot.backend.common.security.adapter.web;

import cargopilot.backend.common.error.ApiErrors;
import cargopilot.backend.common.error.CommonError;
import cargopilot.backend.common.history.Callers;
import cargopilot.backend.common.logging.LogFields;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.common.security.TokenClaims;
import cargopilot.backend.common.security.port.PermissionLookup;
import cargopilot.backend.common.security.port.PermissionLookup.SignedInUser;
import cargopilot.backend.common.tenancy.TenantContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Optional;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;

/**
 * Between the check of the token and that of the access rules. The signed token is the only source of the company: a caller
 * cannot name another one. The company's database then says what the user may do, limited to what the company has bought, and in
 * which office they are. What the token says about the office is replaced, because it may be a quarter of an hour old.
 * A system administrator has no company, so nothing is asked.
 */
public class TenantFilter extends OncePerRequestFilter {
    private final Callers callers;
    private final ObjectProvider<PermissionLookup> users;
    private final PackageCheck packages;
    private final ApiErrors errors;
    private final HandlerExceptionResolver failures;

    /**
     * @param users looked up late: they are read through JPA, and the security filters are made before it
     * @param failures answers as it does for a controller, such as when the database is down
     */
    public TenantFilter(Callers callers, ObjectProvider<PermissionLookup> users, PackageCheck packages, ApiErrors errors, HandlerExceptionResolver failures) {
        this.callers = callers;
        this.users = users;
        this.packages = packages;
        this.errors = errors;
        this.failures = failures;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        if (!(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken token)) {
            chain.doFilter(req, res);
            return;
        }
        String tenant = token.getToken().getClaimAsString(TokenClaims.TENANT);
        LogFields.identify(tenant, token.getToken().getClaimAsString(TokenClaims.OFFICE), token.getName());
        try {
            TenantContext.call(tenant, () -> {
                try {
                    if (tenant == null) {
                        callers.identify(token.getToken(), req);
                        chain.doFilter(req, res);
                    } else {
                        asUserOf(tenant, token, req, res, chain);
                    }
                } catch (IOException e) {
                    throw new UncheckedIOException(e);
                } catch (ServletException e) {
                    throw new WrappedServletException(e);
                }
                return null;
            });
        } catch (UncheckedIOException e) {
            throw e.getCause();
        } catch (WrappedServletException e) {
            throw e.cause;
        }
    }

    private void asUserOf(String tenant, JwtAuthenticationToken token, HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        Optional<SignedInUser> found;
        try {
            found = users.getObject().find(token.getName());
        } catch (RuntimeException e) {
            if (failures.resolveException(req, res, null, e) == null) {
                throw e;
            }
            return;
        }
        if (found.isEmpty()) {
            callers.identify(token.getToken(), req);
            errors.write(req, res, CommonError.UNAUTHENTICATED, "the user does not exist or is not active any more");
            return;
        }
        var user = found.get();
        var now = asOfNow(tenant, token, user);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(now);
        SecurityContextHolder.setContext(context);
        LogFields.identify(tenant, user.office(), token.getName());
        callers.identify(now.getToken(), req);
        chain.doFilter(req, res);
    }

    private JwtAuthenticationToken asOfNow(String tenant, JwtAuthenticationToken token, SignedInUser user) {
        // What Spring noted about the sign-in stays.
        var authorities = new ArrayList<GrantedAuthority>(token.getAuthorities());
        user.rights().stream().filter(right -> right.program() == null || packages.shows(tenant, right.program()))
                .forEach(right -> authorities.add(new SimpleGrantedAuthority(right.permission())));
        var jwt = Jwt.withTokenValue(token.getToken().getTokenValue())
                .headers(headers -> headers.putAll(token.getToken().getHeaders()))
                .claims(claims -> {
                    claims.putAll(token.getToken().getClaims());
                    claims.put(TokenClaims.OFFICE, user.office());
                    claims.put(TokenClaims.TIME_ZONE, user.zone().getId());
                }).build();
        return new JwtAuthenticationToken(jwt, authorities, token.getName());
    }

    private static class WrappedServletException extends RuntimeException {
        private final ServletException cause;

        WrappedServletException(ServletException cause) {
            super(cause);
            this.cause = cause;
        }
    }
}
