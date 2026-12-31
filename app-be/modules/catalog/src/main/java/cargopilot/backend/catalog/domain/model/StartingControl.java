package cargopilot.backend.catalog.domain.model;

import jakarta.persistence.Embeddable;

/** One button that a starting role has. */
@Embeddable
public record StartingControl(String programCode, String controlCode) {}
