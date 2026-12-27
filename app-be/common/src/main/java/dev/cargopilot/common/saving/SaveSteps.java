package dev.cargopilot.common.saving;

import dev.cargopilot.common.error.Problem;
import dev.cargopilot.common.persistence.BaseEntity;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * What is special about saving one kind of record. {@link Saves} calls the steps, always in this order (ADR 0035).
 *
 * @param <N> what is sent for a new record
 * @param <C> what is sent to change one
 */
public interface SaveSteps<N, C, E extends BaseEntity> {
    /** For the log, such as "trade partner". */
    String name();

    JpaRepository<E, Long> repository();

    /** Replace it to lock the record, or whatever must not change meanwhile. */
    default E find(long id) {
        return repository().findById(id).orElseThrow(() -> Problem.notFound(name(), id));
    }

    /** Before: makes the record and fills in what can be worked out. What is wrong is said in {@link #check}. */
    E create(N body);

    /** Before: the same for a stored record. */
    void change(E record, C body);

    /** Before: says everything that is wrong, with {@link Saving#wrong}. Changes nothing. */
    default void check(Saving<E> saving) {}

    /** The lines that belong to the record, such as containers. The record has its id. */
    default void writeLines(Saving<E> saving) {}

    /**
     * After: tells others, by the outbox or by the save of another record. In the same transaction, so a failure here saves nothing.
     * The record itself has been checked and must stay as it is.
     */
    default void after(Saving<E> saving) {}
}
