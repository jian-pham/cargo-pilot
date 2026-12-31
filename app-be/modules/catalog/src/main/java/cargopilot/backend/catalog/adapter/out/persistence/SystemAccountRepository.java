package cargopilot.backend.catalog.adapter.out.persistence;

import cargopilot.backend.catalog.application.port.out.SystemAccountStore;
import cargopilot.backend.catalog.domain.model.SystemAccount;
import cargopilot.backend.common.signin.adapter.persistence.AccountRepository;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface SystemAccountRepository extends AccountRepository<SystemAccount>, SystemAccountStore {
    @Override
    @Modifying
    @Query(nativeQuery = true, value = """
            update catalog.system_account set
              locked_until = case when failed_logins + 1 >= :max then now() + interval '15 minutes' else locked_until end,
              failed_logins = case when failed_logins + 1 >= :max then 0 else failed_logins + 1 end,
              updated_at = now(), updated_by = :author
            where id = :id""")
    void countFailure(long id, int max, String author);

    @Override
    @Query("select a from SystemAccount a where a.loginId ilike :pattern escape '\\' or a.displayName ilike :pattern escape '\\'")
    Page<SystemAccount> search(String pattern, Pageable page);

    @Override
    @Query("select a.loginId from SystemAccount a where a.loginId in :loginIds")
    List<String> findLoginIds(Collection<String> loginIds);

    @Override
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from SystemAccount a where a.active = true order by a.id")
    List<SystemAccount> findActiveForUpdate();
}
