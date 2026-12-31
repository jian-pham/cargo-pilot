package cargopilot.backend.common.signin.adapter.persistence;

import cargopilot.backend.common.signin.Account;
import cargopilot.backend.common.signin.port.AccountStore;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
public interface AccountRepository<A extends Account> extends JpaRepository<A, Long>, AccountStore<A> {
    @Override
    Optional<A> findByLoginId(String loginId);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from #{#entityName} a where a.id = :id")
    Optional<A> findForUpdate(long id);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from #{#entityName} a where a.linkHash = :hash")
    Optional<A> findByLinkForUpdate(String hash);

    @Override
    void countFailure(long id, int max, String author);

    @Override
    @Modifying
    @Query("""
            update #{#entityName} a set a.failedLogins = 0, a.lockedUntil = null, a.updatedAt = instant, a.updatedBy = :author
            where a.id = :id and a.failedLogins > 0""")
    void clearFailures(long id, String author);
}
