package cargopilot.backend.common.rules;

import java.util.List;
import java.util.Map;

/** Something that must be true of a record. {@code values} are texts, also of a field that is yes or no. */
public record Condition(String field, Comparison comparison, List<String> values) {
    private static final int MOST_LETTERS = 100;

    public Condition {
        values = values == null ? List.of() : List.copyOf(values);
    }

    /** @param allowed the only values that the field can have, or empty when it is a free text */
    public boolean fits(List<String> allowed) {
        return comparison != null && comparison.takes(values.size()) && values.stream().allMatch(value -> !value.isBlank() && value.length() <= MOST_LETTERS)
                && (allowed.isEmpty() || allowed.containsAll(values));
    }

    /**
     * @param before the fields as they are stored, or null for a new record
     * @param now the fields as they are to be saved, empty text for nothing
     */
    boolean isMet(Map<String, String> before, Map<String, String> now) {
        String value = now.getOrDefault(field, "");
        return switch (comparison) {
            case IS, ONE_OF -> values.contains(value);
            case IS_NOT -> !values.contains(value);
            case EMPTY -> value.isEmpty();
            case NOT_EMPTY -> !value.isEmpty();
            case CHANGED -> before != null && !value.equals(before.getOrDefault(field, ""));
        };
    }
}
