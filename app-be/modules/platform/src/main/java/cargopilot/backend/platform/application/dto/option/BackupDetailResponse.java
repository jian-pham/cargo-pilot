package cargopilot.backend.platform.application.dto.option;

/** @param compared with the options of now */
public record BackupDetailResponse(BackupResponse backup, OptionFile file, OptionDifferences compared) {}
