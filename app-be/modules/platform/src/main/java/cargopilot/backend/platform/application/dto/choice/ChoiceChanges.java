package cargopilot.backend.platform.application.dto.choice;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** What was changed in a choice list, saved as a whole or not at all (ADR 0030). A refusal names the row: {@code changed[3].name}. */
public record ChoiceChanges(
        @NotNull @Size(max = MOST) List<@NotNull @Valid NewChoice> added,
        @NotNull @Size(max = MOST) List<@NotNull @Valid ChangedChoice> changed,
        @Size(max = MOST) List<@NotNull @Valid DeletedChoice> deleted) {
    private static final int MOST = 200;

    public ChoiceChanges {
        deleted = deleted == null ? List.of() : deleted;
    }
}
