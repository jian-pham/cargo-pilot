package dev.cargopilot.catalog.dto;

import java.util.List;
import java.util.Map;

/**
 * A program as the system administrator sees it.
 *
 * @param name the main one, for every language that is not in names
 * @param sold a package has to have it. Every company has the others
 * @param fixed it cannot be turned off
 * @param own the system administrator added it. Only such a one can be deleted, and its controls changed
 * @param packages how many have it
 */
public record SystemProgramResponse(String code, String name, Map<String, String> names, boolean active, boolean fixed, boolean own, boolean sold, long packages,
        List<ButtonResponse> controls, int version) {}
