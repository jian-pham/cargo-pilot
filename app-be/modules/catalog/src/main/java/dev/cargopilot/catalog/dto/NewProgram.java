package dev.cargopilot.catalog.dto;

import dev.cargopilot.platform.api.AddedProgram;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * @param page which page of the frontend it opens, such as modules/master/partner, or null. Nobody here knows whether there is such a page
 * @param controls in the order of the screen, or null
 */
public record NewProgram(
        @NotBlank @Pattern(regexp = AddedProgram.CODE) String code,
        @NotBlank @Size(max = 100) String name,
        @Size(max = 200) @Pattern(regexp = PAGE) String page,
        @Size(max = 50) List<@NotNull @Valid NewControl> controls) {
    /** Empty for none. */
    static final String PAGE = "([A-Za-z0-9-]+(/[A-Za-z0-9-]+)*)?";
}
