package dev.cargopilot.catalog.dto;

import java.util.List;

/**
 * A program as the system administrator sees it.
 *
 * @param name the main one. The menu may call it otherwise
 * @param sold a package has to have it. Every company has the others
 * @param fixed it cannot be turned off
 * @param own the system administrator added it. Only such a one can be deleted, and its controls changed
 * @param reserved the product keeps the code for a screen that is not built. It is in the menu only, and cannot be sold, until it is added or a release brings it
 * @param page which page of the frontend it opens, or null
 * @param url what the address shows instead of the code, or null
 * @param packages how many have it
 * @param version null for a reserved one, which is stored nowhere in the catalog
 */
public record SystemProgramResponse(String code, String name, boolean active, boolean fixed, boolean own, boolean reserved, boolean sold,
        String page, String url, long packages, List<ButtonResponse> controls, Integer version) {}
