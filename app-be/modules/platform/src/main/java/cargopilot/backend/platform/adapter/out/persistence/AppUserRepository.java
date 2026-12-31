package cargopilot.backend.platform.adapter.out.persistence;

import cargopilot.backend.common.signin.adapter.persistence.AccountRepository;
import cargopilot.backend.platform.application.dto.office.OfficeUse;
import cargopilot.backend.platform.application.dto.user.UserRight;
import cargopilot.backend.platform.application.port.out.AppUserStore;
import cargopilot.backend.platform.domain.model.AppUser;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface AppUserRepository extends AccountRepository<AppUser>, AppUserStore {
    @Override
    boolean existsByRolesCodeAndActiveTrue(String roleCode);

    @Override
    boolean existsByRolesId(long roleId);

    @Override
    boolean existsByIdNotAndRolesCodeAndActiveTrue(long id, String roleCode);

    @Override
    long countByActiveTrue();

    @Override
    long countByIdNotAndActiveTrue(long id);

    @Override
    long countByOfficeCodeAndActiveTrue(String officeCode);

    @Override
    @Query("select new cargopilot.backend.platform.application.dto.office.OfficeUse(u.officeCode, count(u)) from AppUser u where u.active = true and u.officeCode in :offices group by u.officeCode")
    List<OfficeUse> countActiveByOffice(Collection<String> offices);

    @Override
    @Query("select u from AppUser u where (u.loginId ilike :pattern escape '\\' or u.displayName ilike :pattern escape '\\') and (:office is null or u.officeCode = :office)")
    Page<AppUser> search(String pattern, String office, Pageable page);

    @Override
    boolean existsByLoginIdAndActiveTrueAndRolesSystemTrue(String loginId);

    @Override
    @Query("""
            select new cargopilot.backend.platform.application.dto.user.UserRight(o.code, o.timeZone, c.code, c.programCode)
            from AppUser u join Office o on o.code = u.officeCode left join ProgramControl c
              on c.code in (select p from AppUser g join g.roles r join r.permissions p where g.loginId = :loginId)
              or exists (select 1 from AppUser a join a.roles s where a.loginId = :loginId and s.system = true)
            where u.loginId = :loginId and u.active = true""")
    List<UserRight> findRights(String loginId);

    @Override
    @Query("select distinct p from AppUser u join u.roles r join r.permissions p where u.loginId = :loginId and u.active = true and p in :codes")
    Set<String> findHeld(String loginId, Collection<String> codes);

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
