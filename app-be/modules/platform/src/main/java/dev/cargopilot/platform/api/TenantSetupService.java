package dev.cargopilot.platform.api;

import java.time.ZoneId;

/** What a system administrator does inside the database of the current company, until it runs itself. Nothing here shows its data. */
public interface TenantSetupService {
    /** Gives the first office the time zone of the company. Only once: an office that was changed since stays as it is. */
    void prepareFirstOffice(ZoneId zone);

    /**
     * A link to choose a password. For a company without an active administrator it adds the first one. Otherwise only for
     * an administrator who exists, such as one who forgot the password; then name and email stay as they are.
     */
    AdministratorLink inviteAdministrator(String loginId, String displayName, String email);
}
