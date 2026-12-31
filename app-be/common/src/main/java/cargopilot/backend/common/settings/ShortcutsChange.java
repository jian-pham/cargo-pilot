package cargopilot.backend.common.settings;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Map;

/**
 * The shortcuts that somebody set differently from the product, of a tenant's user or a system administrator. Only the form is
 * checked: which actions exist, and which keys the browser leaves us, only the frontend knows.
 *
 * @param shortcuts the keys, such as {@code mod+shift+k}, by the name of the action, such as {@code list.new}. Null: no keys
 */
public record ShortcutsChange(@NotNull @Size(max = 100) Map<
        @Pattern(regexp = "[a-zA-Z]{1,30}(\\.[a-zA-Z]{1,30}){1,2}") String,
        @Pattern(regexp = "(mod\\+)?(alt\\+)?(shift\\+)?[^\\s+]{1,20}") String> shortcuts) {}
