package cargopilot.backend.trial.application.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** What was changed in the table, saved as a whole or not at all (ADR 0030). New orders come from the forms. */
public record DemoOrderChanges(@NotNull @Size(max = 200) List<@NotNull @Valid DemoOrderRequest> changed) {}
