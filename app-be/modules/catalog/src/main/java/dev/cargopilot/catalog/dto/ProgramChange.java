package dev.cargopilot.catalog.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;

/**
 * What is null or absent stays as it is.
 *
 * @param names all of them, by language. One that is left out goes back to that of the product
 * @param controls all of them, in the order of the screen. Only for a program that was added
 */
public record ProgramChange(@Size(max = 100) String name, Map<String, String> names, Boolean active, @Size(max = 50) List<@NotNull @Valid NewControl> controls,
        int version) {}
