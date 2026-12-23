package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.entity.AppUser;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/**
 * The updates are single statements that count in the database: two failures at the same moment both count,
 * which reading, adding and saving would not guarantee. They bypass the auditing listener, so they name the author.
 */
public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByLoginId(String loginId);

    /** Locks the row. Renewing and revoking sessions take it first, so a renewal can never slip past a revocation. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from AppUser u where u.id = :id")
    Optional<AppUser> findForUpdate(long id);

    /**
     * The failure that reaches {@code max} locks the login for 15 minutes and starts the count again. One that was already
     * under way when the lock was set must not lift it. Native, because
     * Hibernate casts the end of the lock to a time without zone, which is an hour wrong when the clocks change.
     */
    @Modifying
    @Query(nativeQuery = true, value = """
            update platform.app_user set
              locked_until = case when failed_logins + 1 >= :max then now() + interval '15 minutes' else locked_until end,
              failed_logins = case when failed_logins + 1 >= :max then 0 else failed_logins + 1 end,
              updated_at = now(), updated_by = :author
            where id = :id""")
    void countFailure(long id, int max, String author);

    @Modifying
    @Query("""
            update AppUser u set u.failedLogins = 0, u.lockedUntil = null, u.updatedAt = instant, u.updatedBy = :author
            where u.id = :id and u.failedLogins > 0""")
    void clearFailures(long id, String author);
}
