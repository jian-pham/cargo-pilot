package dev.cargopilot.platform.service;

import java.util.Map;

/** The keys that users chose for themselves (02-design/shortcuts-of-users.md). Only what differs from the product. */
public interface ShortcutService {
    /** Keys by the name of the action. Null: the user wants none for it. */
    Map<String, String> of(String loginId);

    /** Replaces all of them. */
    void keep(String loginId, Map<String, String> shortcuts);
}
