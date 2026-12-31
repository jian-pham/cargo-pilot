package cargopilot.backend.catalog.application.dto.program;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** An added program that {@link ProgramChanges} deletes. */
public record DeletedProgram(@NotBlank @Size(max = 30) String code, int version) {}
