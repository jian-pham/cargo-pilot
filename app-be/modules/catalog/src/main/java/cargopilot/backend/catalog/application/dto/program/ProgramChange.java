package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.platform.api.AddedProgram;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * What is null or absent stays as it is.
 *
 * @param newCode the code to show. An added program is renamed. One whose code the product knows keeps that inside, and gets this as its alias
 * @param name the main one. What the menu calls it, also in other languages, is set there
 * @param url empty takes it away: the address then has the code
 * @param controls all of them, in the order of the screen. Only for a program that was added
 */
public record ProgramChange(@Pattern(regexp = AddedProgram.CODE) String newCode, @Size(max = 100) String name, Boolean active,
        @Size(max = 100) @Pattern(regexp = NewProgram.URL) String url,
        @Size(max = 50) List<@NotNull @Valid NewControl> controls, int version) {}
