package cargopilot.backend.common.saving;

import cargopilot.backend.common.persistence.BaseEntity;
import java.util.Collection;
import java.util.Set;

/**
 * What is special about a record that is saved in a whole table (ADR 0030). The steps of {@link SaveSteps} count for each of its rows,
 * and what they refuse is said at the row: {@code changed[3].name}.
 */
public interface TableSteps<N, C extends StoredRow, E extends BaseEntity> extends SaveSteps<N, C, E> {
    /** Those of the changed and deleted rows. One that is missing is refused at its row. Replace it to lock them, in one order, so that two tables cannot block each other. */
    default Collection<E> findAll(Set<Long> ids) {
        return repository().findAllById(ids);
    }

    /** Before: says what is wrong with a record that is to be deleted. */
    default void checkDelete(Saving<E> saving) {}

    /** Before: says what only the rows together show, such as a code that two of them have. After the checks of every row. */
    default void checkTable(SavingTable<N, C, E> table) {}

    /** After: tells others that the record is gone, in the same transaction. */
    default void afterDelete(Saving<E> saving) {}
}
