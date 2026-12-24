package dev.cargopilot.platform.service;

import dev.cargopilot.common.web.RequestContext;
import dev.cargopilot.platform.dto.ColumnsChange;
import dev.cargopilot.platform.dto.SettingsResponse;

/** What a company and its users set on the screens. */
public interface SettingService {
    /** One finished answer for a screen and its popups. */
    SettingsResponse of(String place, RequestContext caller);

    /** The caller's own arrangement of the grid of a screen. */
    SettingsResponse arrange(String place, ColumnsChange body, RequestContext caller);

    /** Back to the arrangement of the company. */
    void forget(String place, RequestContext caller);
}
