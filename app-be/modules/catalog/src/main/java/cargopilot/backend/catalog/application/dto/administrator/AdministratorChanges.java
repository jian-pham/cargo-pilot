package cargopilot.backend.catalog.application.dto.administrator;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** What was changed in the table, saved as a whole or not at all (ADR 0030). A refusal names the row: {@code changed[3].active}. */
public record AdministratorChanges(
        @NotNull @Size(max = MOST) List<@NotNull @Valid NewAdministrator> added,
        @NotNull @Size(max = MOST) List<@NotNull @Valid ChangedAdministrator> changed) {
    private static final int MOST = 200;
}
