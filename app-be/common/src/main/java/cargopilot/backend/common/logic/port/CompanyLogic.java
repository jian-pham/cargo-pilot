package cargopilot.backend.common.logic.port;

import cargopilot.backend.common.logic.LogicOption;
import java.util.List;
import java.util.Map;

/** What the system administrator chose for each company (ADR 0036). The catalog module supplies it, from memory. */
public interface CompanyLogic {
    /**
     * For the company that the call works for.
     *
     * @throws IllegalStateException when its choice is none of this version. It never counts as the default: that would calculate another way without a word
     */
    <T> T get(LogicOption<T> option);

    /** What was chosen, by the name of the option. One that is not in it follows the product. */
    Map<String, String> chosen(String tenant);

    /**
     * In which order the options of a record run for the company that the call works for, by their names (ADR 0041). Empty when nothing was set, and for a call of no company.
     *
     * @param record the name of its steps, such as "demo order"
     */
    List<String> orderOf(String record);

    /** The country of the company, whose usual choices count where it chose nothing. */
    String countryOf(String tenant);
}
