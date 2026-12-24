package dev.cargopilot.catalog.dto;

import jakarta.validation.constraints.Size;

/** What is null or absent stays as it is. */
public record ProgramChange(@Size(max = 100) String nameEn, @Size(max = 100) String nameVi, Boolean active, int version) {}
