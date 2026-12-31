package cargopilot.backend.catalog.application.port.in;

import cargopilot.backend.common.settings.OwnSettings;
import java.util.Map;

/** What system administrators set for themselves. Only what differs from the product is stored. */
public interface SystemSettingService {
    OwnSettings of(String loginId);

    /** Replaces all of them (02-design/shortcuts-of-users.md). */
    void keepShortcuts(String loginId, Map<String, String> shortcuts);

    void keepAnimations(String loginId, boolean animations);
}
