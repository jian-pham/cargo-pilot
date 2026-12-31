package cargopilot.backend.platform.adapter.in.schedule;

import cargopilot.backend.platform.application.port.in.OptionBackupService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** When the application was off at the end of a week or a month, the backup is made at the next look. */
@Component
class OptionBackupJob {
    private final OptionBackupService backups;

    OptionBackupJob(OptionBackupService backups) {
        this.backups = backups;
    }

    @Scheduled(fixedDelayString = "${cargopilot.options.backup-check-every}")
    void run() {
        backups.run();
    }
}
