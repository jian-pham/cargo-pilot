package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.FirstAdministrator;
import dev.cargopilot.catalog.dto.PasswordLinkResponse;

/** The one thing a system administrator does to the users of a company. */
public interface FirstAdministratorService {
    /** A link for the first administrator of an active company, or for an administrator who lost the password. */
    PasswordLinkResponse makeLink(String tenant, FirstAdministrator request);
}
