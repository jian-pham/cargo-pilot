package cargopilot.backend.platform.application.dto.option;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/**
 * The configuration file: every option that the company changed. What is not in it follows the product.
 *
 * @param format the shape of the file, see {@link #FORMAT}
 * @param version how many changes the options had had
 * @param savedBy who made the last of them, null when there was none
 * @param savedAt when, as text in UTC and not as milliseconds, because people read the file
 * @param sections by place, as in setting_value, and in it by the name of the option
 */
public record OptionFile(int format, @NotNull String tenant, int version, String savedBy, String savedAt,
        @NotNull Map<String, @NotNull Map<String, @NotNull @Valid Entry>> sections) {
    public static final int FORMAT = 1;

    /** @param locked users follow it, only for the columns of a screen. Left out when it is false, as in the files from before there were locks */
    public record Entry(@NotNull JsonNode value, @JsonInclude(JsonInclude.Include.NON_DEFAULT) boolean locked) {}
}
