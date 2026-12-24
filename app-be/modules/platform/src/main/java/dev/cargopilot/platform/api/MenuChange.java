package dev.cargopilot.platform.api;

import dev.cargopilot.common.error.CommonError;
import dev.cargopilot.common.error.Problem;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.Map;
import java.util.Objects;

/**
 * The values of one entry that shall change. Null or absent: it stays as this layer has it. One that equals the layer before removes
 * what this layer had. The names are checked further where they are used, because only a new entry needs them.
 *
 * @param names all of them, by language. One that is left out goes back to the layer before
 * @param version the one that was read, null when this layer stored nothing then
 */
public record MenuChange(
        @Size(max = 30) String parentCode,
        @Size(max = 100) String name,
        Map<String, String> names,
        @Size(max = 50) @Pattern(regexp = "[a-z][a-z0-9-]*") String icon,
        @PositiveOrZero @Max(1_000_000) Integer sortOrder,
        Boolean hidden,
        Integer version) {
    /** Refuses when somebody else stored something, or took it away, since the entry was read. */
    public static void checkVersion(Integer sent, Integer stored) {
        if (!Objects.equals(sent, stored)) {
            throw Problem.of(CommonError.STALE_VERSION, "version " + sent + " was sent, the entry is at " + stored);
        }
    }

    /** Only names, for a screen that knows nothing of the menu. */
    public static MenuChange ofNames(String name, Map<String, String> names) {
        return new MenuChange(null, name, names, null, null, null, null);
    }
}
