package cargopilot.backend.common.saving;

import cargopilot.backend.common.history.CurrentCall;
import java.time.Instant;
import java.util.List;

/** What a {@link SystemStep} knows of a save. No value of the record is in it. */
public final class SystemSaving {
    /**
     * An option of the record in this save.
     *
     * @param choice null for a number, which is no choice
     * @param ran false when {@link OptStep#when} said that this is no case for it
     */
    public record Option(String name, String choice, boolean ran) {}

    private final String name;
    private final Saving<?> saving;

    SystemSaving(String name, Saving<?> saving) {
        this.name = name;
        this.saving = saving;
    }

    /** create, update, delete, or the name of the action. */
    public String verb() {
        return saving.verb();
    }

    /** The kind of record, such as "trade partner". */
    public String name() {
        return name;
    }

    /** Null while a new record is only checked. */
    public Long id() {
        return saving.record().getId();
    }

    /** When the save began. */
    public Instant at() {
        return saving.at();
    }

    /** The login id of who saves it. */
    public String user() {
        var call = CurrentCall.get();
        return call == null || call.loginId() == null ? CurrentCall.SYSTEM : call.loginId();
    }

    /** The code of the office that the user works in, or null for work without one. */
    public String office() {
        var call = CurrentCall.get();
        return call == null ? null : call.office();
    }

    /** In the order in which they ran. */
    public List<Option> options() {
        return saving.options().stream().map(SystemSaving::shown).toList();
    }

    private static <T> Option shown(OptRun<?, T> run) {
        var option = run.step().option();
        return new Option(option.name(), option.choices().isEmpty() ? null : option.write(run.choice()), run.acts());
    }

    /** As {@link Saving#wrong}. */
    public void wrong(String field, String code, Object... values) {
        saving.wrong(field, code, values);
    }

    /** As {@link Saving#warn}. */
    public void warn(String field, String code, Object... values) {
        saving.warn(field, code, values);
    }
}
