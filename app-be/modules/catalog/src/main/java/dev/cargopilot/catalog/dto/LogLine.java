package dev.cargopilot.catalog.dto;

import dev.cargopilot.catalog.constant.AuditAction;
import dev.cargopilot.common.time.UserTime;
import java.util.Map;

/** @param tenantCode null for what concerns no registered company: a customer, a package, an administrator or a connection test */
public record LogLine(Long id, UserTime at, String by, AuditAction action, String tenantCode, Map<String, Object> before, Map<String, Object> after) {}
