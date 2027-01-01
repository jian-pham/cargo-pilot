package cargopilot.backend.platform.application.dto.choice;

import cargopilot.backend.common.saving.table.StoredRow;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.Map;

/**
 * One row of {@link ChoiceChanges}, with all its values.
 *
 * @param names by language, checked where they are used
 * @param version the one that the user saw
 */
public record ChangedChoice(
        @NotNull Long id,
        @NotBlank @Size(max = 100) String name,
        @NotNull Map<String, String> names,
        @NotNull @PositiveOrZero Integer sortOrder,
        @NotNull Boolean active,
        @Size(max = 200) String remark,
        int version) implements StoredRow {}
