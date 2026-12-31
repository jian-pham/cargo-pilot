package cargopilot.backend.catalog.application.dto.subscription;

/** How many packages have a program. */
public record PackageUses(String program, long packages) {}
