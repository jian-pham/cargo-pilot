package cargopilot.backend.platform.application.dto.option;

import cargopilot.backend.common.time.UserTime;
import cargopilot.backend.platform.domain.model.BackupKind;
import java.time.LocalDate;

/** @param period the first day of the week or month */
public record BackupResponse(long id, BackupKind kind, LocalDate period, UserTime createdAt, int version) {}
