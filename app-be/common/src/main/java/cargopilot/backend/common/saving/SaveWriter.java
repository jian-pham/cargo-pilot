package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.common.persistence.RecordStore;
import java.util.List;

/** Writes what was checked, and sees to it that it stays so. */
final class SaveWriter {
    private SaveWriter() {}

    /** @param deleted whose records go. Last, so that a record can be emptied and deleted in one save of a table (ADR 0030) */
    static <E extends BaseEntity> void write(SaveSteps<?, ?, E> steps, List<Saving<E>> rows, List<Saving<E>> deleted) {
        var repository = steps.repository();
        writeRecords(repository, rows);
        rows.forEach(steps::writeLines);
        deleted.forEach(saving -> repository.delete(saving.record()));
        repository.flush();
        rows.forEach(Saving::written);
    }

    /** What an action changed. */
    static <E extends BaseEntity> void write(RecordStore<E, Long> repository, Saving<E> saving) {
        repository.saveAndFlush(saving.record());
        saving.written();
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

    /** Nothing that runs after the write may change a record: it was checked already, and the change would not be. */
    static <E extends BaseEntity> void requireUnchanged(SaveSteps<?, ?, E> steps, List<Saving<E>> rows) {
        steps.repository().flush();
        for (var saving : rows) {
            E record = saving.record();
            if (record.getVersion() != saving.writtenVersion()) {
                throw new IllegalStateException("the " + steps.name() + " " + record.getId() + " was changed after it was checked and written");
            }
        }
    }
}
