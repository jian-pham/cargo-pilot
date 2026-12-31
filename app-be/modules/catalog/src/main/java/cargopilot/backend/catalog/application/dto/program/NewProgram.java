package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.platform.api.AddedProgram;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * @param url what the address shows instead of the code, such as partners, or null
 * @param controls in the order of the screen, or null
 */
public record NewProgram(
        @NotBlank @Pattern(regexp = AddedProgram.CODE) String code,
        @NotBlank @Size(max = 100) String name,
        @Size(max = 100) @Pattern(regexp = URL) String url,
        @Size(max = 50) List<@NotNull @Valid NewControl> controls) {
    /** Empty for none. The last word is no number and not "new": in an address those name a record. */
    static final String URL = "((?!(.*/)?(new|[0-9]+)$)[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?";
}
