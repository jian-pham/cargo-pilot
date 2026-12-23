package dev.cargopilot.platform.repository;

import dev.cargopilot.common.signin.AccountRepository;
import dev.cargopilot.platform.entity.AppUser;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AppUserRepository extends AccountRepository<AppUser> {
    boolean existsByRoleCodeAndActiveTrue(String roleCode);

    @Override
    @Modifying
    @Query(nativeQuery = true, value = """
            update platform.app_user set
              locked_until = case when failed_logins + 1 >= :max then now() + interval '15 minutes' else locked_until end,
              failed_logins = case when failed_logins + 1 >= :max then 0 else failed_logins + 1 end,
              updated_at = now(), updated_by = :author
            where id = :id""")
    void countFailure(long id, int max, String author);
}
