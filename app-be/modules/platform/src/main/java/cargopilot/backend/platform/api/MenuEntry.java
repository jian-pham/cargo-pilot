package cargopilot.backend.platform.api;

import java.util.List;
import java.util.Map;

/**
 * One entry of a menu for the administrator who may change it. The values are those that count now, all layers applied.
 *
 * @param own made by this administrator, so it can be deleted
 * @param changed the names of the fields in which this layer differs from the one before
 * @param fixed it cannot be hidden
 * @param version of what this layer stores, or null while it stores nothing
 * @param alias the code that the system administrator gave to a program, shown instead of its own, or null
 */
public record MenuEntry(MenuKind kind, String code, String parentCode, String name, Map<String, String> names, String icon, int sortOrder, boolean hidden,
        boolean own, List<String> changed, boolean fixed, Integer version, String alias) {}
