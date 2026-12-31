package cargopilot.backend.catalog.application.dto.administrator;

import cargopilot.backend.common.time.UserTime;

/** The only answer that ever has the link. */
public record AdministratorCreated(AdministratorResponse administrator, String link, UserTime expiresAt) {}
