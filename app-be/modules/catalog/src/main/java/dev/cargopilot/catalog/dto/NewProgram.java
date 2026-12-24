package dev.cargopilot.catalog.dto;

import dev.cargopilot.platform.api.AddedProgram;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;

/**
 * @param names by language, or null
 * @param controls in the order of the screen, or null
 */
public record NewProgram(
        @NotBlank @Pattern(regexp = AddedProgram.CODE) String code,
        @NotBlank @Size(max = 100) String name,
        Map<String, String> names,
        @Size(max = 50) List<@NotNull @Valid NewControl> controls) {}
