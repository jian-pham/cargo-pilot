package cargopilot.backend.common.logic;

import java.util.Map;

/** A record that keeps the choices it was made with (ADR 0036), so that a company can choose otherwise without changing its old records. */
public interface KeepsChoices {
    /** By the name of the option. One that is not in it did not exist yet when the record was made. */
    Map<String, String> getChoices();
}
