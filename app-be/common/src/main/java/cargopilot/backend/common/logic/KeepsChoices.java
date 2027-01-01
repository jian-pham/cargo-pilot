package cargopilot.backend.common.logic;

import java.util.Map;

/** A record that keeps the choices it was made with (ADR 0036), so that a company can choose otherwise without changing its old records. */
public interface KeepsChoices {
    /** By the name of the option. One that is not in it did not exist yet when the record was made. */
    Map<String, String> getChoices();

    /**
     * Called once, by {@code RecordGate} and for a new record only, before its first step reads one: the choices of today, of every option that is kept, and those that the record had already.
     * Whoever makes the record may give it some, as a trial does, and need not give any. The column cannot be updated.
     */
    void keepChoices(Map<String, String> choices);

    /**
     * Whether the choice of this record counts although the option follows today. Only for one that somebody tried for this very record: a choice that is left from
     * when the option was still kept must not count.
     */
    default boolean isTried(LogicOption<?> option) {
        return false;
    }
}
