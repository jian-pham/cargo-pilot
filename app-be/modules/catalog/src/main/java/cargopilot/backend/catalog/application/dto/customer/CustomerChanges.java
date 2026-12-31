package cargopilot.backend.catalog.application.dto.customer;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** What was changed in the table, saved as a whole or not at all (ADR 0030). A refusal names the row: {@code changed[3].name}. */
public record CustomerChanges(
        @NotNull @Size(max = MOST) List<@NotNull @Valid NewCustomer> added,
        @NotNull @Size(max = MOST) List<@NotNull @Valid ChangedCustomer> changed) {
    private static final int MOST = 200;
}
