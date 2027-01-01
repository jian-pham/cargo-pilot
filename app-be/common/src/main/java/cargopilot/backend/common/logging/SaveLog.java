package cargopilot.backend.common.logging;

import cargopilot.backend.common.saving.step.SystemSaving;
import cargopilot.backend.common.saving.step.SystemStep;
import cargopilot.backend.common.tenancy.TenantContext;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * One line for each record that was saved, with the options that counted for it (ADR 0039). "skipped" means that the record was no case for one; the others may still have had nothing to do. Written after the commit, because a save that fails at its very end saved nothing.
 * It names what the company chose and never a value of the record. The number of an option is left out: it is an amount.
 */
@Component
class SaveLog implements SystemStep {
    private static final Logger log = LoggerFactory.getLogger("cargopilot.save");

    @Override
    public void after(SystemSaving saving) {
        if (!log.isInfoEnabled()) {
            return;
        }
        String line = lineOf(saving);
        String tenant = TenantContext.current();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                write(tenant, line);
            }
        });
    }

    private static String lineOf(SystemSaving saving) {
        String options = saving.options().stream()
                .map(option -> option.name() + (option.choice() == null ? "" : "=" + option.choice()) + (option.ran() ? "" : " skipped")).collect(Collectors.joining(", "));
        return saving.verb() + " " + saving.name() + " " + saving.id() + (options.isEmpty() ? "" : ": " + options);
    }

    /** A system administrator who works in the database of a company, and a job, have no company in their lines. */
    private static void write(String tenant, String line) {
        if (MDC.get(LogFields.TENANT) != null) {
            log.info(line);
            return;
        }
        try (var named = MDC.putCloseable(LogFields.TENANT, tenant)) {
            log.info(line);
        }
    }
}
