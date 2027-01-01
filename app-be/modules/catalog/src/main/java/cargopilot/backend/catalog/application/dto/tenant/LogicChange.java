package cargopilot.backend.catalog.application.dto.tenant;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;

/**
 * @param values all that are chosen, by the name of the option. One that is left out follows the product
 * @param orders in which order options run, by the name of the record: the names of its options. Null changes nothing; a record that is left out, or has none, follows the product
 */
public record LogicChange(@NotNull Map<String, String> values, Map<String, List<String>> orders, int version) {}
