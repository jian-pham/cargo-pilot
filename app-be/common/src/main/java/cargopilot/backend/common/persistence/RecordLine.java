package cargopilot.backend.common.persistence;

import cargopilot.backend.common.history.NotInHistory;
import jakarta.persistence.MappedSuperclass;

/**
 * A line that belongs to a record, such as a container of a bill, in a table of its own (ADR 0043). It is saved with its record, never alone.
 *
 * <p>The record maps it with {@code @OneToMany(mappedBy = …, cascade = ALL, orphanRemoval = true)}, {@code @OrderBy("place")} and {@code @BatchSize}, and
 * gives no setter for the list. The line points to its record with a lazy {@code @ManyToOne} that is {@link NotInHistory}.
 */
@MappedSuperclass
public abstract class RecordLine extends BaseEntity {
    @NotInHistory
    private int place;

    /** The record that it belongs to. Its history shows what happened to the line. */
    public abstract BaseEntity owner();

    /** Where it stands in the list as it was sent, from 0. What is wrong with it is said at {@code lines[place].amount}. */
    public int getPlace() {
        return place;
    }

    public void setPlace(int place) {
        this.place = place;
    }
}
