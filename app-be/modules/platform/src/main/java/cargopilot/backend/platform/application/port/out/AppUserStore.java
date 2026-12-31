package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.signin.port.AccountStore;
import cargopilot.backend.platform.application.dto.office.OfficeUse;
import cargopilot.backend.platform.application.dto.user.UserRight;
import cargopilot.backend.platform.domain.model.AppUser;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface AppUserStore extends AccountStore<AppUser> {
    boolean existsByRolesCodeAndActiveTrue(String roleCode);

    boolean existsByRolesId(long roleId);

    /** Whether anybody else is active with this role. */
    boolean existsByIdNotAndRolesCodeAndActiveTrue(long id, String roleCode);

    long countByActiveTrue();

    /** The same without one of them. */
    long countByIdNotAndActiveTrue(long id);

    long countByOfficeCodeAndActiveTrue(String officeCode);

    /** No row for an office without any. */
    List<OfficeUse> countActiveByOffice(Collection<String> offices);

    /** {@code pattern} comes from PageQuery.like(), which escapes with a backslash. Without {@code office} it finds the users of all. */
    Page<AppUser> search(String pattern, String office, Pageable page);

    boolean existsByLoginIdAndActiveTrueAndRolesSystemTrue(String loginId);

    /**
     * What an active user may do, whatever the company has bought, and where they work. One statement, because it runs on every
     * request. No row for a login that does not exist or is not active.
     */
    List<UserRight> findRights(String loginId);

    /** Which of these codes the roles of an active user hold. For the rights that this database does not know. */
    Set<String> findHeld(String loginId, Collection<String> codes);
}
