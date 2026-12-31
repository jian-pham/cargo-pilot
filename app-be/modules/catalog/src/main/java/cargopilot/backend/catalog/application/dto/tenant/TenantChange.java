package cargopilot.backend.catalog.application.dto.tenant;

import cargopilot.backend.common.i18n.SupportedLanguage;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** What may change later. Country and currency are part of what the company is, and the time zone only filled in its first office. */
public record TenantChange(@NotBlank @Size(max = 200) String name, @NotNull @SupportedLanguage String language, int version) {}
