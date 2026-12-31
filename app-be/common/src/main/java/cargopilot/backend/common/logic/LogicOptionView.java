package cargopilot.backend.common.logic;

import java.util.List;

/**
 * One logic option as people see it. Both sites show the same.
 *
 * @param programs that it reaches, by the name that the reader knows
 * @param choices empty for a number, which has min and max
 * @param value null while the company follows {@code initial}, the value of the product
 */
public record LogicOptionView(String name, String label, String help, List<String> programs, List<Choice> choices, String min, String max,
        String initial, String value) {
    public record Choice(String value, String label) {}
}
