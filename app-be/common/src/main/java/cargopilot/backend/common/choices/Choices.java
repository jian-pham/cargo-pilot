package cargopilot.backend.common.choices;

import java.util.Map;

/** The choice lists of the current company. The module platform answers; here because every save asks (02-design/choice-lists.md). */
public interface Choices {
    /** The fields of this program that take a choice, each with the code of its list. */
    Map<String, String> fieldsOf(String program);

    /** Whether a record may get this choice now. It cannot be deleted until the transaction ends. */
    boolean offers(String list, String code);
}
