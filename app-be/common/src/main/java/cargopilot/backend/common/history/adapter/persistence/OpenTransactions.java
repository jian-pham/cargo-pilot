package cargopilot.backend.common.history.adapter.persistence;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.engine.spi.TransactionCompletionCallbacks.AfterCompletionCallback;
import org.hibernate.engine.spi.TransactionCompletionCallbacks.BeforeCompletionCallback;

/** What each running transaction changed so far. It is written just before the commit. */
class OpenTransactions {
    private final ChangeWriter writer;
    /** By session, which has one transaction at a time. Removed when the transaction ends, however it ends. */
    private final Map<SharedSessionContractImplementor, PendingChanges> pending = new ConcurrentHashMap<>();

    OpenTransactions(ChangeWriter writer) {
        this.writer = writer;
    }

    PendingChanges changesOf(SharedSessionContractImplementor session) {
        return pending.computeIfAbsent(session, key -> {
            var changes = new PendingChanges();
            // After the last flush and before the commit.
            session.getTransactionCompletionCallbacks().registerCallback((BeforeCompletionCallback) ending -> ending.doWork(connection -> writer.write(connection, changes.all())));
            session.getTransactionCompletionCallbacks().registerCallback((AfterCompletionCallback) (committed, ended) -> pending.remove(session));
            return changes;
        });
    }
}
