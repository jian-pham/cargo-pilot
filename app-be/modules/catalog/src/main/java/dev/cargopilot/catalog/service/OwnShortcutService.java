package dev.cargopilot.catalog.service;

import java.util.Map;

/** The keys that system administrators chose for themselves. Only what differs from the product. */
public interface OwnShortcutService {
    /** Keys by the name of the action. Null: none for it. */
    Map<String, String> of(String loginId);

    /** Replaces all of them. */
    void keep(String loginId, Map<String, String> shortcuts);
}
