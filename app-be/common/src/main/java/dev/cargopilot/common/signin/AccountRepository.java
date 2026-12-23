package dev.cargopilot.common.signin;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.NoRepositoryBean;

/**
 * The updates are single statements that count in the database: two failures at the same moment both count,
 * which reading, adding and saving would not guarantee. They bypass the auditing listener, so they name the author.
 */
@NoRepositoryBean
public interface AccountRepository<A extends Account> extends JpaRepository<A, Long> {
    Optional<A> findByLoginId(String loginId);

    /** Locks the row. Renewing and revoking sessions take it first, so a renewal can never slip past a revocation. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from #{#entityName} a where a.id = :id")
    Optional<A> findForUpdate(long id);

    /** Locks the row, so of two callers with one link the second finds it spent. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from #{#entityName} a where a.linkHash = :hash")
    Optional<A> findByLinkForUpdate(String hash);

    /**
     * The failure that reaches {@code max} locks the login for 15 minutes and starts the count again. One that was already
     * under way when the lock was set must not lift it. Each kind of account writes this with its own table: it is native,
     * because Hibernate casts the end of the lock to a time without zone, which is an hour wrong when the clocks change.
     */
    void countFailure(long id, int max, String author);

    @Modifying
    @Query("""
            update #{#entityName} a set a.failedLogins = 0, a.lockedUntil = null, a.updatedAt = instant, a.updatedBy = :author
            where a.id = :id and a.failedLogins > 0""")
    void clearFailures(long id, String author);
}
