package dev.cargopilot.platform.application.service.menu;

import dev.cargopilot.common.i18n.Languages;
import dev.cargopilot.platform.api.MenuLayer;
import dev.cargopilot.platform.api.MenuTree;
import dev.cargopilot.platform.api.StandardMenu;
import dev.cargopilot.platform.application.port.out.MenuSettingStore;
import dev.cargopilot.platform.domain.model.MenuSetting;
import java.util.Collection;
import org.springframework.stereotype.Component;

/** The menu of the current company. One query: the standard is in memory. */
@Component
public class CompanyMenu {
    private final StandardMenu standard;
    private final MenuSettingStore settings;
    private final Languages languages;

    CompanyMenu(StandardMenu standard, MenuSettingStore settings, Languages languages) {
        this.standard = standard;
        this.settings = settings;
        this.languages = languages;
    }

    public MenuTree now() {
        return with(settings.findAll()).tree();
    }

    MenuLayer with(Collection<MenuSetting> own) {
        return new MenuLayer(standard.menu(), own.stream().map(MenuSetting::values).toList(), MenuLayer.COMPANY_PREFIX, languages);
    }
}
