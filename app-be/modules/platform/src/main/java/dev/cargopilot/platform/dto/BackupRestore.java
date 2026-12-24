package dev.cargopilot.platform.dto;

import jakarta.validation.constraints.NotNull;

/** @param version of the options that the user compared the backup with */
public record BackupRestore(@NotNull Integer version) {}
