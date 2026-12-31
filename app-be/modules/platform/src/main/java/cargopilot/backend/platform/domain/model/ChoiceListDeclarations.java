package cargopilot.backend.platform.domain.model;

import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * The choice lists that the product has, as the modules declare them in choice-lists/{module}.yml. The choices themselves stand in
 * migrations. A mistake in a file stops the start.
 *
 * @param lists by code
 */
public record ChoiceListDeclarations(Map<String, ChoiceList> lists) {
    /** @param fields that take a choice of the list, by the code of their program */
    public record ChoiceList(ChoiceListKind kind, Map<String, List<String>> fields) {}

    public ChoiceListDeclarations {
        var seen = new HashSet<String>();
        lists.forEach((code, list) -> {
            must(list != null && list.kind() != null, code + " needs a kind");
            must(list.fields() != null && !list.fields().isEmpty(), code + " has no field");
            list.fields().forEach((program, fields) -> {
                must(fields != null && !fields.isEmpty(), code + " has no field in " + program);
                fields.forEach(field -> must(seen.add(program + "." + field), program + "." + field + " has two lists"));
            });
        });
    }

    /** The fields of this program that take a choice, each with the code of its list. */
    public Map<String, String> fieldsOf(String program) {
        var found = new LinkedHashMap<String, String>();
        lists.forEach((code, list) -> list.fields().getOrDefault(program, List.of()).forEach(field -> found.put(field, code)));
        return found;
    }

    private static void must(boolean right, String otherwise) {
        if (!right) {
            throw new IllegalStateException("choice list files are wrong: " + otherwise);
        }
    }
}
