package dev.cargopilot.catalog.application.port.in;

import dev.cargopilot.catalog.application.dto.administrator.AdministratorChange;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorChanges;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorCreated;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorResponse;
import dev.cargopilot.catalog.application.dto.administrator.AdministratorsSaved;
import dev.cargopilot.catalog.application.dto.administrator.NewAdministrator;
import dev.cargopilot.catalog.application.dto.administrator.PasswordLinkResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;

/** The system administrators, managed by each other. */
public interface AdministratorService {
    PageResult<AdministratorResponse> list(PageQuery query);

    AdministratorResponse get(long id);

    /** Without a password. The answer has the link to choose one. */
    AdministratorCreated create(NewAdministrator request, String caller);

    /** Making somebody inactive ends their sessions. Never the caller, and never the last active one. */
    AdministratorResponse change(long id, AdministratorChange request, String caller);

    /** Adds and changes them all, or none, by the rules of {@link #create} and {@link #change}. A refusal names every row that is in the way. */
    AdministratorsSaved save(AdministratorChanges body, String caller);

    /** Ends the sessions as well. The password works until the link is used. */
    PasswordLinkResponse makeLink(long id);

    /**
     * For whoever runs the server, when nobody can sign in: the first administrator, or a new link for one who lost the password.
     *
     * @throws IllegalStateException for a new login while an active administrator exists, and for one who is inactive. Its message is for the operator
     */
    PasswordLinkResponse letIn(String loginId);
}
