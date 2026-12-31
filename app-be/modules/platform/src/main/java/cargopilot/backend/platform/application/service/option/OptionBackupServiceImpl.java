package cargopilot.backend.platform.application.service.option;

import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import cargopilot.backend.platform.application.port.in.OptionBackupService;
import cargopilot.backend.platform.application.port.out.OptionBackupStore;
import cargopilot.backend.platform.domain.model.BackupKind;
import cargopilot.backend.platform.domain.model.OptionBackup;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

/**
 * Makes a backup of the options of each company when a week or a month has ended. When the application was off at that moment it is made
 * at the next look, and holds the options of then.
 */
@Service
class OptionBackupServiceImpl implements OptionBackupService {
    private static final Logger log = LoggerFactory.getLogger(OptionBackupServiceImpl.class);

    private final OptionFileServiceImpl files;
    private final OptionBackupStore backups;
    private final TenantRegistry tenants;
    private final TransactionTemplate tx;
    private final JsonMapper json;

    OptionBackupServiceImpl(OptionFileServiceImpl files, OptionBackupStore backups, TenantRegistry tenants, TransactionTemplate tx, JsonMapper json) {
        this.files = files;
        this.backups = backups;
        this.tenants = tenants;
        this.tx = tx;
        this.json = json;
    }

    @Override
    public void run() {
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
