package cargopilot.backend.catalog.application.dto.customer;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The code never changes. The state has calls of its own. */
public record CustomerChange(@NotBlank @Size(max = 200) String name, @Size(max = 200) String contact, int version) {}
