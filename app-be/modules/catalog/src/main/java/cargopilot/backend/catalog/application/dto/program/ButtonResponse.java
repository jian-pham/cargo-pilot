package cargopilot.backend.catalog.application.dto.program;

import java.util.Map;

/**
 * @param code the permission, such as partner:write
 * @param name the main one, for every language that is not in names
 */
public record ButtonResponse(String code, String name, Map<String, String> names) {}
