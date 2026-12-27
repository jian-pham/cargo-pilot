package dev.cargopilot.common.saving;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.persistence.BaseEntity;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * The one way to save a business record (ADR 0035): open, fill in, check, write, after. A module gives its {@link SaveSteps} and cannot
 * leave a step out. The service opens the transaction, because the catalog has another database than the companies.
 */
@Component
public class Saves {
    public <N, E extends BaseEntity> E create(SaveSteps<N, ?, E> steps, N body) {
        requireTransaction(steps);
        return finish(steps, new Saving<>(steps.create(body), true));
    }

    /** @param version of the record that the user saw */
    public <C, E extends BaseEntity> E change(SaveSteps<?, C, E> steps, long id, int version, C body) {
        requireTransaction(steps);
        E record = steps.find(id);
        Problem.checkVersion(version, record.getVersion());
        steps.change(record, body);
        return finish(steps, new Saving<>(record, false));
    }

    private static <E extends BaseEntity> E finish(SaveSteps<?, ?, E> steps, Saving<E> saving) {
        steps.check(saving);
        if (!saving.allWrong().isEmpty()) {
            throw Problem.fields(saving.allWrong());
        }
        var repository = steps.repository();
        // Flushed so that a refusal by the database comes before the next steps, and the answer carries the new version.
        E record = repository.saveAndFlush(saving.record());
        steps.writeLines(saving);
        repository.flush();
        int checked = record.getVersion();
        steps.after(saving);
        repository.flush();
        if (record.getVersion() != checked) {
            throw new IllegalStateException("the " + steps.name() + " " + record.getId() + " was changed after it was checked and written");
        }
        return record;
    }

    /** Without one, a step that fails would leave the steps before it saved. */
    private static void requireTransaction(SaveSteps<?, ?, ?> steps) {
        if (!TransactionSynchronizationManager.isActualTransactionActive() || TransactionSynchronizationManager.isCurrentTransactionReadOnly()) {
            throw new IllegalStateException("saving a " + steps.name() + " needs @Transactional on the method of the service");
        }
    }
}
