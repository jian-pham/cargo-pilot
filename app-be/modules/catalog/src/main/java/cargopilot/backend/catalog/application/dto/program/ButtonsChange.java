package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.platform.api.ButtonGroup;
import cargopilot.backend.platform.api.ButtonValues;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * All buttons of one program, in their order. What is wrong with one is said at its field by the service, not by annotations.
 *
 * @param controls the plain rights of an added program, such as opening it. Null leaves them as they are
 */
public record ButtonsChange(
        @NotNull Integer version,
        @Size(max = 50) List<@Valid NewControl> controls,
        @NotNull @Size(max = 20) List<@NotNull ButtonGroup> groups,
        @NotNull @Size(max = 50) List<@NotNull ButtonValues> buttons) {}
