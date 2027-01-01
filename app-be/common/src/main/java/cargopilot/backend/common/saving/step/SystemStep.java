package cargopilot.backend.common.saving.step;

/**
 * Runs at every create, update and delete of a company's records, at every row of a table and at every action, without a module listing it (ADR 0039).
 * A component is enough. It knows only what every record has, and gets no way to the record itself, so it cannot change one. What the catalog saves for
 * {@code /system} belongs to no company and does not come here: {@link cargopilot.backend.common.tenancy.TenantContext} names none then.
 *
 * <p>It reaches every save of the system, so it is quick. It cannot use {@link cargopilot.backend.common.saving.RecordGate}, which knows it.
 */
public interface SystemStep {
    /** Before anything is written, after all other checks: refuses with {@link SystemSaving#wrong} or asks with {@link SystemSaving#warn}. */
    default void check(SystemSaving saving) {}

    /** After the record is written, in the same transaction, which can still fail. */
    default void after(SystemSaving saving) {}
}
