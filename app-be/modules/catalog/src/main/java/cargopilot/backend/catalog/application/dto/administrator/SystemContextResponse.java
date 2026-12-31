package cargopilot.backend.catalog.application.dto.administrator;

import java.util.Map;

/**
 * @param shortcuts the keys this person chose, by the name of the action. Only what differs from the product
 * @param animations whether this person wants to see things move
 */
public record SystemContextResponse(String loginId, String displayName, Map<String, String> shortcuts, boolean animations) {}
