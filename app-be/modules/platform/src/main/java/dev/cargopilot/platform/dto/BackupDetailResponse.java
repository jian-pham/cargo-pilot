package dev.cargopilot.platform.dto;

/** @param compared with the options of now */
public record BackupDetailResponse(BackupResponse backup, OptionFile file, OptionDifferences compared) {}
