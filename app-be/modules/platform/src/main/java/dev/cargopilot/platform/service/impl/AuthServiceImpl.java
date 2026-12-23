package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.tenancy.TenantRegistry;
import dev.cargopilot.platform.constant.PlatformError;
import dev.cargopilot.platform.dto.TokenResponse;
import dev.cargopilot.platform.repository.AppUserRepository;
import dev.cargopilot.platform.service.AuthService;
import dev.cargopilot.platform.service.SessionService;
import org.springframework.data.domain.AuditorAware;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class AuthServiceImpl implements AuthService {
    private static final int MAX_FAILURES = 5;

    private final AppUserRepository users;
    private final SessionService sessions;
    private final PasswordEncoder passwords;
    private final TenantRegistry tenants;
    private final AuditorAware<String> auditor;
    private final String decoyHash;

    AuthServiceImpl(AppUserRepository users, SessionService sessions, PasswordEncoder passwords, TenantRegistry tenants, AuditorAware<String> auditor) {
        this.users = users;
        this.sessions = sessions;
        this.passwords = passwords;
        this.tenants = tenants;
        this.auditor = auditor;
        this.decoyHash = passwords.encode("no user has this password");
    }

    @Override
    public void checkTenant(String tenant) {
        if (!tenants.isActive(tenant)) {
            // As slow as a wrong password, so timing does not tell which companies exist.
            passwords.matches("", decoyHash);
            throw badCredentials();
        }
    }

    /** Keeps the failure count although the call is refused, hence noRollbackFor. */
    @Override
    @Transactional(noRollbackFor = Problem.class)
    public TokenResponse login(String loginId, String password) {
        var user = users.findByLoginId(loginId).orElse(null);
        // Hash even for an unknown user, so timing does not tell which logins exist.
        boolean matches = passwords.matches(password, user == null ? decoyHash : user.getPasswordHash());
        if (user == null || !user.isActive() || user.isLocked()) {
            throw badCredentials();
        }
        String author = auditor.getCurrentAuditor().orElseThrow();
        if (!matches) {
            users.countFailure(user.getId(), MAX_FAILURES, author);
            throw badCredentials();
        }
        users.clearFailures(user.getId(), author);
        return sessions.open(user);
    }

    /** Keeps the revocation although the call is refused, hence noRollbackFor. */
    @Override
    @Transactional(noRollbackFor = Problem.class)
    public TokenResponse refresh(String refreshToken) {
        var token = sessions.claim(refreshToken).orElseThrow(AuthServiceImpl::badRefresh);
        if (token.isSpent()) {
            // Two holders of one token: one of them stole it. Neither may continue.
            sessions.revoke(token.getFamilyId());
            throw badRefresh();
        }
        if (!token.isUsable() || !token.getUser().isActive()) {
            throw badRefresh();
        }
        return sessions.renew(token);
    }

    @Override
    @Transactional(noRollbackFor = Problem.class)
    public void logout(String refreshToken) {
        sessions.claim(refreshToken).ifPresent(token -> sessions.revoke(token.getFamilyId()));
    }

    @Override
    @Transactional(noRollbackFor = Problem.class)
    public void logoutEverywhere(String loginId) {
        sessions.revokeAllOf(users.findByLoginId(loginId).orElseThrow(() -> Problem.notFound("user", loginId)));
    }

    private static Problem badCredentials() {
        return Problem.of(PlatformError.BAD_CREDENTIALS, "company, login id or password is wrong, or the login is locked");
    }

    private static Problem badRefresh() {
        return Problem.of(PlatformError.BAD_REFRESH_TOKEN, "the refresh token is unknown, spent, revoked or expired");
    }
}
