package dev.cargopilot.catalog.service;

import dev.cargopilot.catalog.dto.StartingRightsChange;
import dev.cargopilot.catalog.dto.StartingRightsResponse;
import dev.cargopilot.catalog.dto.StartingRoleResponse;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** What the roles of a new company may do. A company that exists keeps its own. */
public interface StartingRoleService {
    /** Without ADMIN, which always has everything. */
    List<StartingRoleResponse> list();

    StartingRightsResponse rights(String code, Locale locale);

    StartingRightsResponse change(String code, StartingRightsChange body, Locale locale);

    /** The codes of the buttons, by the code of the role. */
    Map<String, Set<String>> rights();
}
