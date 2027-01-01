package cargopilot.backend.common.saving.internal;

import cargopilot.backend.common.history.CurrentCall;
import cargopilot.backend.common.saving.step.SystemSaving;
import java.time.Instant;
import java.util.List;

/** Lets a step of the whole system see a save without its record. */
final class SystemView implements SystemSaving {
    private final String name;
    private final SavingRecord<?> saving;

    SystemView(String name, SavingRecord<?> saving) {
        this.name = name;
        this.saving = saving;
    }

    @Override
    public String verb() {
        return saving.verb();
    }

    @Override
    public String name() {
        return name;
    }

    @Override
    public Long id() {
        return saving.record().getId();
    }

    @Override
    public Instant at() {
        return saving.at();
    }

    @Override
    public String user() {
        var call = CurrentCall.get();
        return call == null || call.loginId() == null ? CurrentCall.SYSTEM : call.loginId();
    }

    @Override
    public String office() {
        var call = CurrentCall.get();
        return call == null ? null : call.office();
    }

    @Override
    public List<Option> options() {
        return saving.options().stream().map(SystemView::shown).toList();
    }

    private static <T> Option shown(OptRun<?, T> run) {
        var option = run.step().option();
        return new Option(option.name(), option.choices().isEmpty() ? null : option.write(run.choice()), run.acts());
    }

    @Override
    public void wrong(String field, String code, Object... values) {
        saving.wrong(field, code, values);
    }

    @Override
    public void warn(String field, String code, Object... values) {
        saving.warn(field, code, values);
    }
}
