package dev.cargopilot.platform.service.impl;

import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuTree;
import dev.cargopilot.platform.api.StandardMenu;
import dev.cargopilot.platform.entity.MenuSetting;
import dev.cargopilot.platform.repository.MenuSettingRepository;
import java.util.Collection;
import org.springframework.stereotype.Component;

/** The menu of the current company. One query: the standard is in memory. */
@Component
class CompanyMenu {
    private final StandardMenu standard;
    private final MenuSettingRepository settings;

    CompanyMenu(StandardMenu standard, MenuSettingRepository settings) {
        this.standard = standard;
        this.settings = settings;
    }

    MenuTree now() {
        return with(settings.findAll()).tree();
    }

    MenuLayer with(Collection<MenuSetting> own) {
        return new MenuLayer(standard.menu(), own.stream().map(MenuSetting::values).toList(), MenuLayer.COMPANY_PREFIX);
    }
}
