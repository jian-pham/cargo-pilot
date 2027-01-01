package cargopilot.backend.common.saving.step;

import java.time.Instant;
import java.util.List;

/** What a {@link SystemStep} knows of a save. No value of the record is in it. */
public interface SystemSaving {
    /**
     * An option of the record in this save.
     *
     * @param choice null for a number, which is no choice
     * @param ran false when {@link OptStep#when} said that this is no case for it
     */
    record Option(String name, String choice, boolean ran) {}

    /** create, update, delete, or the name of the action. */
    String verb();

    /** The kind of record, such as "trade partner". */
    String name();

    /** Null while a new record is only checked. */
    Long id();

    /** When the save began. */
    Instant at();

    /** The login id of who saves it. */
    String user();

    /** The code of the office that the user works in, or null for work without one. */
    String office();

    /** In the order in which they ran. */
    List<Option> options();

    /** As {@link Saving#wrong}. */
    void wrong(String field, String code, Object... values);

    /** As {@link Saving#warn}. */
    void warn(String field, String code, Object... values);
}
