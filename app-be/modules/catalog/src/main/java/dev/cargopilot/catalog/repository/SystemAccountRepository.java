package dev.cargopilot.catalog.repository;

import dev.cargopilot.catalog.entity.SystemAccount;
import dev.cargopilot.common.signin.AccountRepository;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface SystemAccountRepository extends AccountRepository<SystemAccount> {
    @Override
    @Modifying
    @Query(nativeQuery = true, value = """
            update catalog.system_account set
              locked_until = case when failed_logins + 1 >= :max then now() + interval '15 minutes' else locked_until end,
              failed_logins = case when failed_logins + 1 >= :max then 0 else failed_logins + 1 end,
              updated_at = now(), updated_by = :author
            where id = :id""")
    void countFailure(long id, int max, String author);

    /** @param shortcuts JSON, or null for those of the product */
    @Modifying
    @Query(nativeQuery = true, value = """
            update catalog.system_account set shortcuts = cast(:shortcuts as jsonb), updated_at = now(), updated_by = :loginId
            where login_id = :loginId""")
    void keepShortcuts(String loginId, String shortcuts);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. */
    @Query("select a from SystemAccount a where a.loginId ilike :pattern escape '\\' or a.displayName ilike :pattern escape '\\'")
    Page<SystemAccount> search(String pattern, Pageable page);

    @Query("select a.loginId from SystemAccount a where a.loginId in :loginIds")
    List<String> findLoginIds(Collection<String> loginIds);

    /** Locks them, so two administrators cannot make each other inactive at the same moment. In one order, so they cannot block each other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from SystemAccount a where a.active = true order by a.id")
    List<SystemAccount> findActiveForUpdate();
}
