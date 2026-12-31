package cargopilot.backend.platform.application.dto.role;

/** @param system has every control, and nobody can change it */
public record RoleResponse(long id, String code, String name, boolean system, int version) {}
