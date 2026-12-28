package dev.cargopilot.common.signin;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.history.CurrentCall;
import dev.cargopilot.common.signin.port.AccountStore;
import dev.cargopilot.common.signin.port.SessionTokenStore;
import dev.cargopilot.common.tenancy.TenantContext;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Collection;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Consumer;
import org.springframework.data.domain.AuditorAware;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * The rules of passwords, sessions and links, written once: the users of a company and the system administrators are kept
 * in different databases, but guessing and stealing are stopped in the same way. A module makes one for its accounts.
 *
 * <p>It opens no transaction. The caller does, on the database of the accounts. For {@link #open}, {@link #renew} and
 * {@link #end} it must commit although a Problem is thrown: the failure count and the revocation belong to the refusal.
 */
public class SignIn<A extends Account, T extends SessionToken<A>> {
    private static final int MAX_FAILURES = 5;
    private static final int MIN_PASSWORD_LENGTH = 12;
    /** BCrypt reads no more. A longer one is refused, never cut. */
    private static final int MAX_PASSWORD_BYTES = 72;

    /** A session that was opened or renewed. The refresh token exists here only: the database has its hash. */
    public record Session<A>(A account, UUID id, String refreshToken) {
        @Override
        public String toString() {
            return "session " + id;
        }
    }

    /** The constructor of the token's entity. */
    @FunctionalInterface
    public interface TokenFactory<A, T> {
        T create(String tokenHash, UUID familyId, A user, Instant expiresAt);
    }

    private final AccountStore<A> accounts;
    private final SessionTokenStore<T> tokens;
    private final TokenFactory<A, T> factory;
    private final Consumer<Collection<UUID>> revocations;
    private final PasswordEncoder passwords;
    private final AuditorAware<String> auditor;
    private final Duration refreshTtl;
    private final String decoyHash;
    private final SecureRandom random = new SecureRandom();

    /** @param revocations stops the access tokens already issued for these sessions */
    public SignIn(AccountStore<A> accounts, SessionTokenStore<T> tokens, TokenFactory<A, T> factory,
            Consumer<Collection<UUID>> revocations, PasswordEncoder passwords, AuditorAware<String> auditor, Duration refreshTtl) {
        this.accounts = accounts;
        this.tokens = tokens;
        this.factory = factory;
        this.revocations = revocations;
        this.passwords = passwords;
        this.auditor = auditor;
        this.refreshTtl = refreshTtl;
        this.decoyHash = passwords.encode("no user has this password");
    }

    public Session<A> open(String loginId, String password) {
        var account = accounts.findByLoginId(loginId).orElse(null);
        remember(account);
        // Hash even for an unknown login, so timing does not tell which ones exist.
        boolean known = account != null && account.getPasswordHash() != null;
        boolean matches = passwords.matches(password, known ? account.getPasswordHash() : decoyHash);
        if (!known || !account.isActive() || account.isLocked()) {
            throw badCredentials();
        }
        if (!matches) {
            accounts.countFailure(account.getId(), MAX_FAILURES, author());
            throw badCredentials();
        }
        accounts.clearFailures(account.getId(), author());
        return issue(account, UUID.randomUUID());
    }

    /** Refuses like a wrong password, and as slowly, so timing does not tell why. */
    public Problem refuse() {
        passwords.matches("", decoyHash);
        return badCredentials();
    }

    /** Spends the refresh token and issues the next one of its session. */
    public Session<A> renew(String refreshToken) {
        var token = claim(refreshToken).orElseThrow(SignIn::badRefresh);
        if (token.isSpent()) {
            // Two holders of one token: one of them stole it. Neither may continue.
            end(token.getFamilyId());
            throw badRefresh();
        }
        if (!token.isUsable() || !token.getUser().isActive()) {
            throw badRefresh();
        }
        token.spend();
        return issue(token.getUser(), token.getFamilyId());
    }

    /**
     * Ends the session at once. Refused as unavailable when its access tokens could not be stopped;
     * then it still cannot be renewed, and calling again completes it.
     */
    public void end(String refreshToken) {
        claim(refreshToken).ifPresent(token -> {
            remember(token.getUser());
            end(token.getFamilyId());
        });
    }

    /** The same for every session of the account. */
    public void endAll(A account) {
        accounts.findForUpdate(account.getId()).orElseThrow();
        tokens.revokeFamiliesOf(account.getId(), author());
        revocations.accept(tokens.findFamiliesOf(account.getId()));
    }

    /** Ends every session and makes a link to choose a password, in place of the one before. Returns its token, which is stored nowhere. */
    public String makeLink(A account, Instant until) {
        endAll(account);
        String token = newToken();
        account.expectPassword(hash(token), until);
        return token;
    }

    /** Spends a link. Sessions opened with the old password end. A password that is refused leaves the link as it was. */
    public void choosePassword(String link, String password) {
        if (password.codePointCount(0, password.length()) < MIN_PASSWORD_LENGTH) {
            throw Problem.field("password", "tooShort", MIN_PASSWORD_LENGTH);
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw Problem.field("password", "tooManyBytes");
        }
        remember(null);
        var account = accounts.findByLinkForUpdate(hash(link))
                .filter(found -> found.isActive() && found.getLinkExpiresAt().isAfter(Instant.now()))
                .orElseThrow(SignIn::badLink);
        remember(account);
        endAll(account);
        account.choosePassword(passwords.encode(password));
    }

    /** The stored token. Its account is locked until the transaction ends, so nothing else renews or revokes its sessions meanwhile. */
    private Optional<T> claim(String refreshToken) {
        String hash = hash(refreshToken);
        return tokens.findOwner(hash).flatMap(accounts::findForUpdate).flatMap(account -> tokens.findForUpdate(hash));
    }

    /** These calls have no token that says who makes them. Null for a login that does not exist: what was typed instead may be a password. */
    private void remember(A account) {
        CurrentCall.isMadeBy(TenantContext.current(), account == null ? null : account.getLoginId(),
                account == null ? null : account.getDisplayName(), account == null ? null : account.getOfficeCode());
    }

    private void end(UUID family) {
        tokens.revokeFamily(family, author());
        revocations.accept(List.of(family));
    }

    private Session<A> issue(A account, UUID family) {
        String refresh = newToken();
        tokens.save(factory.create(hash(refresh), family, account, Instant.now().plus(refreshTtl)));
        return new Session<>(account, family, refresh);
    }

    private String author() {
        return auditor.getCurrentAuditor().orElseThrow();
    }

    private String newToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public static Problem badLink() {
        return Problem.of(SignInError.BAD_LINK, "the link is unknown, used, replaced or expired");
    }

    private static Problem badCredentials() {
        return Problem.of(SignInError.BAD_CREDENTIALS, "a part of the sign-in is wrong, or the login is locked");
    }

    private static Problem badRefresh() {
        return Problem.of(SignInError.BAD_REFRESH_TOKEN, "the refresh token is unknown, spent, revoked or expired");
    }
}
