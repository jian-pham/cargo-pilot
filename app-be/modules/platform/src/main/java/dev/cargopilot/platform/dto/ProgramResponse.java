package dev.cargopilot.platform.dto;

public record ProgramResponse(String code, String path, String name, MenuEntryResponse area, MenuEntryResponse group) {}
