package cargopilot.backend.platform.application.dto.choice;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.Map;

/**
 * One row of {@link ChoiceChanges}. The code can never be changed later.
 *
 * @param names by language, checked where they are used. May be left out
 */
public record NewChoice(
        @NotBlank @Size(max = 20) @Pattern(regexp = "[A-Z0-9-]*") String code,
        @NotBlank @Size(max = 100) String name,
        Map<String, String> names,
        @NotNull @PositiveOrZero Integer sortOrder,
        @NotNull Boolean active,
        @Size(max = 200) String remark) {
    public NewChoice {
        names = names == null ? Map.of() : names;
    }
}
