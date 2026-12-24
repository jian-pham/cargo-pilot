package dev.cargopilot.platform.repository;

import dev.cargopilot.platform.constant.BackupKind;
import dev.cargopilot.platform.entity.OptionBackup;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OptionBackupRepository extends JpaRepository<OptionBackup, Long> {
    boolean existsByKindAndPeriod(BackupKind kind, LocalDate period);

    List<OptionBackup> findByKindOrderByPeriodDesc(BackupKind kind);

    List<OptionBackup> findAllByOrderByCreatedAtDescIdDesc();
}
