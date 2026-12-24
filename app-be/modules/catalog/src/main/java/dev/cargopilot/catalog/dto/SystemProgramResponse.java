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
 * @param reserved the product keeps the code for a screen that is not built. It is in the menu only, and cannot be sold, until it is added or a release brings it
 * @param packages how many have it
 * @param version null for a reserved one, which is stored nowhere in the catalog
 */
public record SystemProgramResponse(String code, String name, Map<String, String> names, boolean active, boolean fixed, boolean own, boolean reserved, boolean sold,
        long packages, List<ButtonResponse> controls, Integer version) {}
