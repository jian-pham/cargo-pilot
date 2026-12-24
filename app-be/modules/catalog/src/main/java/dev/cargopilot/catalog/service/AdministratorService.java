package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.AdministratorChange;
import dev.cargopilot.catalog.dto.AdministratorCreated;
import dev.cargopilot.catalog.dto.AdministratorResponse;
import dev.cargopilot.catalog.dto.NewAdministrator;
import dev.cargopilot.catalog.dto.PasswordLinkResponse;
import dev.cargopilot.common.paging.PageQuery;
import dev.cargopilot.common.paging.PageResult;

/** The system administrators, managed by each other. */
public interface AdministratorService {
    PageResult<AdministratorResponse> list(PageQuery query);

    AdministratorResponse get(long id);

    /** Without a password. The answer has the link to choose one. */
    AdministratorCreated create(NewAdministrator request);

    /** Making somebody inactive ends their sessions. Never the caller, and never the last active one. */
    AdministratorResponse change(long id, AdministratorChange request, String caller);

    /** Ends the sessions as well. The password works until the link is used. */
    PasswordLinkResponse makeLink(long id);
}
