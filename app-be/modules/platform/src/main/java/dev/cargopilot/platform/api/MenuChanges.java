package dev.cargopilot.platform.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * What was changed in the table of a menu, saved as a whole or not at all (ADR 0030). A refusal names the row: {@code changed[3].name}.
 *
 * @param added own areas and groups, in this order, so that a group can go into an area before it
 */
public record MenuChanges(
        @NotNull @Size(max = MOST) List<@NotNull @Valid MenuRow> added,
        @NotNull @Size(max = MOST) List<@NotNull @Valid MenuRow> changed) {
    private static final int MOST = 200;
}
