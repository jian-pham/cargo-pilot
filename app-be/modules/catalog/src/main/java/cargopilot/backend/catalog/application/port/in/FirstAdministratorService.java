package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.catalog.application.dto.administrator.FirstAdministrator;
import cargopilot.backend.catalog.application.dto.administrator.PasswordLinkResponse;

/** The one thing a system administrator does to the users of a company. */
public interface FirstAdministratorService {
    /** A link for the first administrator of an active company, or for an administrator who lost the password. */
    PasswordLinkResponse makeLink(String tenant, FirstAdministrator request);
}
