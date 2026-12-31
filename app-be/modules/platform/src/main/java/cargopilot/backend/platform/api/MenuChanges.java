package cargopilot.backend.platform.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * What was changed in the table of a menu, saved as a whole or not at all (ADR 0030). A refusal names the row: {@code changed[3].name}.
 *
 * @param added own areas and groups, in this order, so that a group can go into an area before it
 * @param deleted own areas and groups, after everything else, so that what they held can go elsewhere in the same save. May be left out
 */
public record MenuChanges(
        @NotNull @Size(max = MOST) List<@NotNull @Valid MenuRow> added,
        @NotNull @Size(max = MOST) List<@NotNull @Valid MenuRow> changed,
        @Size(max = MOST) List<@NotNull @Valid DeletedMenuRow> deleted) {
    private static final int MOST = 200;

    public MenuChanges {
        deleted = deleted == null ? List.of() : deleted;
    }
}
