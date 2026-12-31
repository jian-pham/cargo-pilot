package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.common.persistence.RecordStore;
import cargopilot.backend.platform.domain.model.BackupKind;
import cargopilot.backend.platform.domain.model.OptionBackup;
import java.time.LocalDate;
import java.util.List;

public interface OptionBackupStore extends RecordStore<OptionBackup, Long> {
    boolean existsByKindAndPeriod(BackupKind kind, LocalDate period);

    List<OptionBackup> findByKindOrderByPeriodDesc(BackupKind kind);

    List<OptionBackup> findAllByOrderByCreatedAtDescIdDesc();
}
