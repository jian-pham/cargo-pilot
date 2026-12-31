package cargopilot.backend.common.settings;

import java.util.Map;

/**
 * What somebody set for themselves in the whole application, a tenant's user or a system administrator.
 *
 * @param shortcuts the keys they chose, by the name of the action. Null: none for it. Only what differs from the product
 * @param animations whether things move on the screen. They do until somebody switches it off
 */
public record OwnSettings(Map<String, String> shortcuts, boolean animations) {}
