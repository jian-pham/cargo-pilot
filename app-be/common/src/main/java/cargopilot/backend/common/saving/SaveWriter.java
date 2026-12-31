package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;

/** Writes what was checked, and runs the steps that come with and after it. */
final class SaveWriter {
    private SaveWriter() {}

    /** @param deleted whose records go. Last, so that a record can be emptied and deleted in one save of a table (ADR 0030) */
    static <E extends BaseEntity> void write(SaveSteps<?, ?, E> steps, List<Saving<E>> rows, List<Saving<E>> deleted, OptSteps options) {
        var repository = steps.repository();
        writeRecords(repository, rows);
        rows.forEach(steps::writeLines);
        deleted.forEach(saving -> repository.delete(saving.record()));
        repository.flush();
        var checked = rows.stream().map(row -> row.record().getVersion()).toList();
        rows.forEach(saving -> {
            steps.after(saving);
            options.after(steps, saving);
        });
        deleted.forEach(saving -> {
            steps.afterDelete(saving);
            options.afterDelete(steps, saving);
        });
        repository.flush();
        requireUnchanged(steps, rows, checked);
    }

    /** Flushed once, with the last row, so that a refusal by the database comes before the next steps, and the answer carries the new version. */
    private static <E extends BaseEntity> void writeRecords(RecordStore<E, Long> repository, List<Saving<E>> rows) {
        for (int i = 0; i < rows.size(); i++) {
            E record = rows.get(i).record();
            if (i < rows.size() - 1) {
                repository.save(record);
            } else {
                repository.saveAndFlush(record);
            }
        }
    }

    /** @param checked the versions that were written */
    private static <E extends BaseEntity> void requireUnchanged(SaveSteps<?, ?, E> steps, List<Saving<E>> rows, List<Integer> checked) {
        for (int i = 0; i < rows.size(); i++) {
            E record = rows.get(i).record();
            if (record.getVersion() != checked.get(i)) {
                throw new IllegalStateException("the " + steps.name() + " " + record.getId() + " was changed after it was checked and written");
            }
        }
    }
}
