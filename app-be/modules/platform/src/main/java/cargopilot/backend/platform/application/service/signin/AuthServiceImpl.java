package cargopilot.backend.platform.application.service.signin;

import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.signin.SignIn;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.platform.application.dto.signin.TokenResponse;
import cargopilot.backend.platform.application.port.in.AuthService;
import cargopilot.backend.platform.application.port.in.TokenService;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.domain.model.AppUser;
import cargopilot.backend.platform.domain.model.RefreshToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A failure count or a revocation is kept although the call is refused, hence noRollbackFor. */
@Service
class AuthServiceImpl implements AuthService {
    private final AppUserStore users;
    private final SignIn<AppUser, RefreshToken> signIn;
    private final TokenService tokens;
    private final TenantRegistry tenants;

    AuthServiceImpl(AppUserStore users, SignIn<AppUser, RefreshToken> signIn, TokenService tokens, TenantRegistry tenants) {
        this.users = users;
        this.signIn = signIn;
        this.tokens = tokens;
        this.tenants = tenants;
    }

    @Override
    public void checkTenant(String tenant) {
        if (!tenants.isActive(tenant)) {
            throw signIn.refuse();
        }
    }

    @Override
    public void checkTenantOfLink(String tenant) {
        if (!tenants.isActive(tenant)) {
            throw SignIn.badLink();
        }
    }

    /** All or nothing: when the old sessions cannot be ended, the link still works. */
    @Override
    @Transactional
    public void choosePassword(String link, String password) {
        signIn.choosePassword(link, password);
    }

    @Override
    @Transactional(noRollbackFor = Problem.class)
    public TokenResponse login(String loginId, String password) {
        return answer(signIn.open(loginId, password));
    }

    @Override
    @Transactional(noRollbackFor = Problem.class)
    public TokenResponse refresh(String refreshToken) {
        return answer(signIn.renew(refreshToken));
    }

    @Override
    @Transactional(noRollbackFor = Problem.class)
    public void logout(String refreshToken) {
        signIn.end(refreshToken);
    }

    @Override
    @Transactional(noRollbackFor = Problem.class)
    public void logoutEverywhere(String loginId) {
        signIn.endAll(users.findByLoginId(loginId).orElseThrow(() -> Problem.notFound("user", loginId)));
    }

    private TokenResponse answer(SignIn.Session<AppUser> session) {
        var access = tokens.issue(session.account(), session.id());
        return new TokenResponse(access.value(), access.expiresIn(), session.refreshToken(), session.account().getDisplayName());
    }
}
