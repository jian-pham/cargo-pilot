package cargopilot.backend.platform.api;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.Map;

/** One row of {@link MenuChanges}: the entry, and what a {@link MenuChange} has. Flat, so that a refusal names the field as the table does. */
public record MenuRow(
        @NotNull MenuKind kind,
        @NotBlank @Size(max = 30) String code,
        @Size(max = 30) String parentCode,
        @Size(max = 100) String name,
        Map<String, String> names,
        @Size(max = 50) @Pattern(regexp = "[a-z][a-z0-9-]*") String icon,
        @PositiveOrZero @Max(1_000_000) Integer sortOrder,
        Boolean hidden,
        Integer version) {
    MenuChange change() {
        return new MenuChange(parentCode, name, names, icon, sortOrder, hidden, version);
    }
}
