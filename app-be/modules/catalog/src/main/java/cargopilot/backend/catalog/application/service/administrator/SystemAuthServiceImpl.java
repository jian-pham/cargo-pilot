package cargopilot.backend.catalog.application.service.administrator;

import cargopilot.backend.catalog.application.dto.administrator.SystemTokenResponse;
import cargopilot.backend.catalog.application.port.in.SystemAuthService;
import cargopilot.backend.catalog.config.CatalogDatabase;
import cargopilot.backend.catalog.domain.model.SystemAccount;
import cargopilot.backend.catalog.domain.model.SystemRefreshToken;
import cargopilot.backend.common.error.Problem;
import cargopilot.backend.common.signin.SignIn;
import cargopilot.backend.platform.api.SystemTokens;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A failure count or a revocation is kept although the call is refused, hence noRollbackFor. */
@Service
class SystemAuthServiceImpl implements SystemAuthService {
    private final SignIn<SystemAccount, SystemRefreshToken> signIn;
    private final SystemTokens tokens;

    SystemAuthServiceImpl(SignIn<SystemAccount, SystemRefreshToken> signIn, SystemTokens tokens) {
        this.signIn = signIn;
        this.tokens = tokens;
    }

    @Override
    @Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, noRollbackFor = Problem.class)
    public SystemTokenResponse login(String loginId, String password) {
        return answer(signIn.open(loginId, password));
    }

    @Override
    @Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, noRollbackFor = Problem.class)
    public SystemTokenResponse refresh(String refreshToken) {
        return answer(signIn.renew(refreshToken));
    }

    @Override
    @Transactional(transactionManager = CatalogDatabase.TRANSACTIONS, noRollbackFor = Problem.class)
    public void logout(String refreshToken) {
        signIn.end(refreshToken);
    }

    /** All or nothing: when the old sessions cannot be ended, the link still works. */
    @Override
    @Transactional(CatalogDatabase.TRANSACTIONS)
    public void choosePassword(String link, String password) {
        signIn.choosePassword(link, password);
    }

    private SystemTokenResponse answer(SignIn.Session<SystemAccount> session) {
        var access = tokens.issue(session.account().getLoginId(), session.account().getDisplayName(), session.id());
        return new SystemTokenResponse(access.value(), access.expiresIn(), session.refreshToken(), session.account().getDisplayName());
    }
}
