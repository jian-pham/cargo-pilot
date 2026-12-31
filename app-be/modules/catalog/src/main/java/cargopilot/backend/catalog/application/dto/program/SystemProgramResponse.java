package cargopilot.backend.catalog.application.dto.program;

import java.util.List;

/**
 * A program as the system administrator sees it.
 *
 * @param code what the source and every database know it by
 * @param alias the code that the system administrator gave it, shown instead of that one, or null
 * @param name the main one. The menu may call it otherwise
 * @param sold a package has to have it. Every company has the others
 * @param fixed it cannot be turned off
 * @param own the system administrator added it. Only such a one can be deleted, and its controls changed
 * @param reserved the product keeps the code for a screen that is not built. It is in the menu only, and cannot be sold, until it is added or a release brings it
 * @param url what the address shows instead of the code, or null
 * @param packages how many have it
 * @param controls the plain rights, as they were entered or a release brought them
 * @param buttons all that a role can be given: the controls together with what was set for the buttons
 * @param version null for a reserved one, which is stored nowhere in the catalog
 */
public record SystemProgramResponse(String code, String alias, String name, boolean active, boolean fixed, boolean own, boolean reserved, boolean sold,
        String url, long packages, List<ButtonResponse> controls, List<ButtonResponse> buttons, Integer version) {}
