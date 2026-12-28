package dev.cargopilot.platform.application.dto.option;

import dev.cargopilot.common.time.UserTime;
import dev.cargopilot.platform.domain.model.BackupKind;
import java.time.LocalDate;

/** @param period the first day of the week or month */
public record BackupResponse(long id, BackupKind kind, LocalDate period, UserTime createdAt, int version) {}
