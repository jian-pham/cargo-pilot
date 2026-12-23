package dev.cargopilot.catalog.dto;

public record AdministratorResponse(Long id, String loginId, String displayName, boolean active, int version) {}
