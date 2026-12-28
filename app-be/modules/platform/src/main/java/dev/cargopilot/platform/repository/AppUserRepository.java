package dev.cargopilot.platform.repository;

import dev.cargopilot.common.signin.AccountRepository;
import dev.cargopilot.platform.dto.OfficeUse;
import dev.cargopilot.platform.dto.UserRight;
import dev.cargopilot.platform.entity.AppUser;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AppUserRepository extends AccountRepository<AppUser> {
    boolean existsByRolesCodeAndActiveTrue(String roleCode);

    boolean existsByRolesId(long roleId);

    /** Whether anybody else is active with this role. */
    boolean existsByIdNotAndRolesCodeAndActiveTrue(long id, String roleCode);

    long countByActiveTrue();

    /** The same without one of them. */
    long countByIdNotAndActiveTrue(long id);

    long countByOfficeCodeAndActiveTrue(String officeCode);

    /** No row for an office without any. */
    @Query("select new dev.cargopilot.platform.dto.OfficeUse(u.officeCode, count(u)) from AppUser u where u.active = true and u.officeCode in :offices group by u.officeCode")
    List<OfficeUse> countActiveByOffice(Collection<String> offices);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. Without {@code office} it finds the users of all. */
    @Query("select u from AppUser u where (u.loginId ilike :pattern escape '\\' or u.displayName ilike :pattern escape '\\') and (:office is null or u.officeCode = :office)")
    Page<AppUser> search(String pattern, String office, Pageable page);

    boolean existsByLoginIdAndActiveTrueAndRolesSystemTrue(String loginId);

    /**
     * What an active user may do, whatever the company has bought, and where they work. One statement, because it runs on every
     * request. No row for a login that does not exist or is not active.
     */
    @Query("""
            select new dev.cargopilot.platform.dto.UserRight(o.code, o.timeZone, c.code, c.programCode)
            from AppUser u join Office o on o.code = u.officeCode left join ProgramControl c
              on c.code in (select p from AppUser g join g.roles r join r.permissions p where g.loginId = :loginId)
              or exists (select 1 from AppUser a join a.roles s where a.loginId = :loginId and s.system = true)
            where u.loginId = :loginId and u.active = true""")
    List<UserRight> findRights(String loginId);

    /** Which of these codes the roles of an active user hold. For the rights that this database does not know. */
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
