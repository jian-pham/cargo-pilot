package cargopilot.backend.common.choices;

import java.util.Collection;
import java.util.Set;

/** Answered by each module that stores choices of a list, asked before one is deleted. It must not need RecordGate, which asks for choices itself. */
public interface ChoiceUse {
    /** The code of the list. */
    String list();

    /** Those of the codes that a record has. */
    Set<String> used(Collection<String> codes);
}
