package dev.cargopilot.platform.application.port.out;

import dev.cargopilot.common.persistence.RecordStore;
import dev.cargopilot.platform.domain.model.BackupKind;
import dev.cargopilot.platform.domain.model.OptionBackup;
import java.time.LocalDate;
import java.util.List;

public interface OptionBackupStore extends RecordStore<OptionBackup, Long> {
    boolean existsByKindAndPeriod(BackupKind kind, LocalDate period);

    List<OptionBackup> findByKindOrderByPeriodDesc(BackupKind kind);

    List<OptionBackup> findAllByOrderByCreatedAtDescIdDesc();
}
