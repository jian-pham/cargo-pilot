package dev.cargopilot.platform.adapter.out.persistence;

import dev.cargopilot.platform.application.port.out.OptionBackupStore;
import dev.cargopilot.platform.domain.model.BackupKind;
import dev.cargopilot.platform.domain.model.OptionBackup;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface OptionBackupRepository extends JpaRepository<OptionBackup, Long>, OptionBackupStore {
    @Override
    boolean existsByKindAndPeriod(BackupKind kind, LocalDate period);

    @Override
    List<OptionBackup> findByKindOrderByPeriodDesc(BackupKind kind);

    @Override
    List<OptionBackup> findAllByOrderByCreatedAtDescIdDesc();
}
