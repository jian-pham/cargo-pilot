package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.tenancy.TenantContext;
import dev.cargopilot.common.tenancy.TenantRegistry;
import dev.cargopilot.platform.constant.BackupKind;
import dev.cargopilot.platform.entity.OptionBackup;
import dev.cargopilot.platform.repository.OptionBackupRepository;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

/**
 * Makes a backup of the options of each company when a week or a month has ended. When the application was off at that moment it is made
 * at the next look, and holds the options of then.
 */
@Component
class OptionBackupJob {
    private static final Logger log = LoggerFactory.getLogger(OptionBackupJob.class);

    private final OptionFileServiceImpl files;
    private final OptionBackupRepository backups;
    private final TenantRegistry tenants;
    private final TransactionTemplate tx;
    private final JsonMapper json;

    OptionBackupJob(OptionFileServiceImpl files, OptionBackupRepository backups, TenantRegistry tenants, TransactionTemplate tx, JsonMapper json) {
        this.files = files;
        this.backups = backups;
        this.tenants = tenants;
        this.tx = tx;
        this.json = json;
    }

    @Scheduled(fixedDelayString = "${cargopilot.options.backup-check-every}")
    void run() {
        for (String tenant : tenants.available()) {
            try {
                look(tenant, LocalDate.now(tenants.zoneOf(tenant)));
            } catch (RuntimeException e) {
                log.warn("The options of {} were not backed up, will retry: {}", tenant, e.getMessage());
            }
        }
    }

    /** @param today on the clock of the company */
    void look(String tenant, LocalDate today) {
        TenantContext.call(tenant, () -> {
            for (BackupKind kind : BackupKind.values()) {
                var period = kind.lastEnded(today);
                if (!backups.existsByKindAndPeriod(kind, period)) {
                    var content = json.writeValueAsString(files.everything(tenant));
                    tx.executeWithoutResult(status -> {
                        backups.saveAndFlush(new OptionBackup(kind, period, content));
                        backups.deleteAll(backups.findByKindOrderByPeriodDesc(kind).stream().skip(kind.kept()).toList());
                    });
                }
            }
            return null;
        });
    }
}
