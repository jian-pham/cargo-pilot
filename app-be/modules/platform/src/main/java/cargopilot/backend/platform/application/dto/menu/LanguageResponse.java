package cargopilot.backend.platform.application.dto.menu;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * @param code two small letters, such as vi
 * @param name in the language itself
 * @param isDefault the one for a reader whose language is not here
 */
public record LanguageResponse(String code, String name, @JsonProperty("default") boolean isDefault) {}
