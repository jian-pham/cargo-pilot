package cargopilot.backend.common.saving.port;

import java.util.Set;

/** The warnings that the caller saw and passes over: a rule by its number and one of the source by its code. A call without a person says the same, or is refused. */
public interface AcceptedWarnings {
    Set<String> ofThisCall();
}
