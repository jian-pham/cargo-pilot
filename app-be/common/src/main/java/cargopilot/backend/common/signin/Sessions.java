package cargopilot.backend.common.signin;

import cargopilot.backend.common.signin.SignIn.Session;
import cargopilot.backend.common.signin.SignIn.TokenFactory;
import cargopilot.backend.common.signin.port.AccountStore;
import cargopilot.backend.common.signin.port.SessionTokenStore;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Consumer;
import org.springframework.data.domain.AuditorAware;

/** Issues the tokens of a session, and ends sessions. The account is always locked before its tokens. */
class Sessions<A extends Account, T extends SessionToken<A>> {
    private final AccountStore<A> accounts;
    private final SessionTokenStore<T> tokens;
    private final TokenFactory<A, T> factory;
    private final Consumer<Collection<UUID>> revocations;
    private final AuditorAware<String> auditor;
    private final Duration refreshTtl;

    Sessions(AccountStore<A> accounts, SessionTokenStore<T> tokens, TokenFactory<A, T> factory, Consumer<Collection<UUID>> revocations,
            AuditorAware<String> auditor, Duration refreshTtl) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.factory = factory;
        this.revocations = revocations;
        this.auditor = auditor;
        this.refreshTtl = refreshTtl;
    }

    /** The stored token. Its account is locked until the transaction ends, so nothing else renews or revokes its sessions meanwhile. */
    Optional<T> claim(String refreshToken) {
        String hash = Secrets.hash(refreshToken);
        return tokens.findOwner(hash).flatMap(accounts::findForUpdate).flatMap(account -> tokens.findForUpdate(hash));
    }

    Session<A> issue(A account, UUID family) {
        String refresh = Secrets.create();
        tokens.save(factory.create(Secrets.hash(refresh), family, account, Instant.now().plus(refreshTtl)));
        return new Session<>(account, family, refresh);
    }

    void end(UUID family) {
        tokens.revokeFamily(family, author());
        revocations.accept(List.of(family));
    }

    void endAll(A account) {
        accounts.findForUpdate(account.getId()).orElseThrow();
        tokens.revokeFamiliesOf(account.getId(), author());
        revocations.accept(tokens.findFamiliesOf(account.getId()));
    }

    private String author() {
        return auditor.getCurrentAuditor().orElseThrow();
    }
}
