package cargopilot.backend.platform.application.port.in;

import cargopilot.backend.common.settings.OwnSettings;
import java.util.Map;

/** What users set for themselves in the whole application. Only what differs from the product is stored. */
public interface OwnSettingService {
    OwnSettings of(String loginId);

    /** Replaces all of them (02-design/shortcuts-of-users.md). */
    void keepShortcuts(String loginId, Map<String, String> shortcuts);

    void keepAnimations(String loginId, boolean animations);
}
