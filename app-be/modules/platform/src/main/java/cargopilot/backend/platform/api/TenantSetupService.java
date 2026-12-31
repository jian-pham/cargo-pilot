package cargopilot.backend.platform.api;

import java.time.ZoneId;
import java.util.Map;
import java.util.Set;

/** What a system administrator does inside the database of the current company, until it runs itself. Nothing here shows its data. */
public interface TenantSetupService {
    /** Gives the first office the time zone of the company. Only once: an office that was changed since stays as it is. */
    void prepareFirstOffice(ZoneId zone);

    /**
     * Gives the roles of a new company the rights that starting roles have today. Nothing happens when the company has users already:
     * its roles are then its own.
     *
     * @param rights the codes of the buttons, by the code of the role
     */
    void prepareRoles(Map<String, Set<String>> rights);

    /**
     * A link to choose a password. For a company without an active administrator it adds the first one. Otherwise only for
     * an administrator who exists, such as one who forgot the password; then name and email stay as they are.
     */
    AdministratorLink inviteAdministrator(String loginId, String displayName, String email);
}
