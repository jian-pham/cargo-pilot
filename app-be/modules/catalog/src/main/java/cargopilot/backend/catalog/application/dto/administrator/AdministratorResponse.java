package cargopilot.backend.catalog.application.dto.administrator;

public record AdministratorResponse(Long id, String loginId, String displayName, boolean active, int version) {}
