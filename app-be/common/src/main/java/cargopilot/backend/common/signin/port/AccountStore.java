package cargopilot.backend.common.signin.port;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.common.signin.Account;
import java.util.Optional;

/**
 * The updates are single statements that count in the database: two failures at the same moment both count,
 * which reading, adding and saving would not guarantee. They bypass the auditing listener, so they name the author.
 */
public interface AccountStore<A extends Account> extends RecordStore<A, Long> {
    Optional<A> findByLoginId(String loginId);

    /** Locks the row. Renewing and revoking sessions take it first, so a renewal can never slip past a revocation. */
    Optional<A> findForUpdate(long id);

    /** Locks the row, so of two callers with one link the second finds it spent. */
    Optional<A> findByLinkForUpdate(String hash);

    /**
     * The failure that reaches {@code max} locks the login for 15 minutes and starts the count again. One that was already
     * under way when the lock was set must not lift it. Each kind of account writes this with its own table: it is native,
     * because Hibernate casts the end of the lock to a time without zone, which is an hour wrong when the clocks change.
     */
    void countFailure(long id, int max, String author);

    void clearFailures(long id, String author);
}
