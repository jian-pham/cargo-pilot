package cargopilot.backend.catalog.application.service.copy;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Reads {@link CatalogCopy} again after a change, before the answer to that change is sent. Only this process learns of it: ADR 0009,
 * "As built".
 */
@Component
public class CatalogReload {
    private static final Logger log = LoggerFactory.getLogger(CatalogReload.class);

    private final CatalogCopy copy;
    private volatile boolean outdated;

    CatalogReload(CatalogCopy copy) {
        this.copy = copy;
    }

    /** Called inside the transaction that changes a name, a package, a subscription, a program or the menu. */
    public void loadAfterCommit() {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                // The change is stored, so its caller must not be told that it failed.
                tryLoad();
            }
        });
    }

    @Scheduled(fixedDelayString = "${cargopilot.catalog.pools.retry-delay}")
    void loadWhenOutdated() {
        if (outdated) {
            tryLoad();
        }
    }

    private void tryLoad() {
        // Before it reads: a failure of somebody else meanwhile must stay noted.
        outdated = false;
        try {
            copy.load();
        } catch (RuntimeException e) {
            outdated = true;
            log.error("The catalog could not be read again after a change. Until the next try the old ones apply", e);
        }
    }
}
