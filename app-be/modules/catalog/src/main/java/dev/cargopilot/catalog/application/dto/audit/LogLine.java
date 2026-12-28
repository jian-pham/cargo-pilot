package dev.cargopilot.catalog.application.dto.audit;

import dev.cargopilot.catalog.domain.model.AuditAction;
import dev.cargopilot.common.time.UserTime;
import java.util.Map;

/** @param tenantCode null for what concerns no registered company: a customer, a package, an administrator or a connection test */
public record LogLine(Long id, UserTime at, String by, AuditAction action, String tenantCode, Map<String, Object> before, Map<String, Object> after) {}
