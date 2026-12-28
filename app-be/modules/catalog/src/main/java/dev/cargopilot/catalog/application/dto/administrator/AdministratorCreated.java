package dev.cargopilot.catalog.application.dto.administrator;

import dev.cargopilot.common.time.UserTime;

/** The only answer that ever has the link. */
public record AdministratorCreated(AdministratorResponse administrator, String link, UserTime expiresAt) {}
