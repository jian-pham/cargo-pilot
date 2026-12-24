package dev.cargopilot.catalog.dto;

import java.util.Map;

/** @param shortcuts the keys this person chose, by the name of the action. Only what differs from the product */
public record SystemContextResponse(String loginId, String displayName, Map<String, String> shortcuts) {}
