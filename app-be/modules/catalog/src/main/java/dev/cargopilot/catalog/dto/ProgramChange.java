package dev.cargopilot.catalog.dto;

import jakarta.validation.constraints.Size;
import java.util.Map;

/**
 * What is null or absent stays as it is.
 *
 * @param names all of them, by language. One that is left out goes back to that of the product
 */
public record ProgramChange(@Size(max = 100) String name, Map<String, String> names, Boolean active, int version) {}
