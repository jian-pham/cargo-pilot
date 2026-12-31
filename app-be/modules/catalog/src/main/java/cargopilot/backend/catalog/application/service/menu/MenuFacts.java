package cargopilot.backend.catalog.application.service.menu;

import cargopilot.backend.catalog.application.service.audit.AuditTexts;
import cargopilot.backend.platform.api.MenuNode;

/** An entry of the standard menu as the audit log has it. */
record MenuFacts(String kind, String code, String parentCode, String name, String names, String icon, int sortOrder, boolean hidden) {
    /** Null for an entry that did not exist, or does not any more. */
    static MenuFacts of(MenuNode node) {
        return node == null ? null : new MenuFacts(node.kind().name(), node.code(), node.parentCode(), node.name(), AuditTexts.names(node.names()), node.icon(), node.sortOrder(),
                node.hidden());
    }
}
