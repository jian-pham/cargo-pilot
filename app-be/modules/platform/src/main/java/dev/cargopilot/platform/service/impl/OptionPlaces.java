package dev.cargopilot.platform.service.impl;

import dev.cargopilot.common.security.PackageCheck;
import dev.cargopilot.platform.api.MenuKind;
import dev.cargopilot.platform.config.SettingDeclarations;
import dev.cargopilot.platform.config.SettingDeclarations.Setting;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Component;

/** Where a company can set an option, and how both are called. */
@Component
class OptionPlaces {
    private final SettingDeclarations declared;
    private final PackageCheck packages;
    private final CompanyMenu menu;
    private final MessageSource texts;

    OptionPlaces(SettingDeclarations declared, PackageCheck packages, CompanyMenu menu, MessageSource texts) {
        this.declared = declared;
        this.packages = packages;
        this.menu = menu;
        this.texts = texts;
    }

    /** Whatever the company bought. */
    Optional<Setting> find(String place, String name) {
        var screen = declared.places().get(place);
        if (screen != null) {
            return screen.uses().stream().map(block -> declared.blocks().get(block).get(name)).filter(Objects::nonNull).findFirst()
                    .or(() -> Optional.ofNullable(screen.own().get(name)));
        }
        return place.startsWith(SettingResolver.BLOCK)
                ? Optional.ofNullable(declared.blocks().getOrDefault(place.substring(SettingResolver.BLOCK.length()), Map.of()).get(name)) : Optional.empty();
    }

    /** Empty also for a screen that the package of the company does not have. */
    Optional<Setting> find(String place, String name, String tenant) {
        return declared.places().containsKey(place) && !packages.shows(tenant, place) ? Optional.empty() : find(place, name);
    }

    /** The names of all screens with something to set, by code, as the company calls them and in the order of its menu. */
    Map<String, String> screens(Locale locale) {
        var screens = new LinkedHashMap<String, String>();
        menu.now().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM && declared.places().containsKey(node.code()))
                .forEach(node -> screens.put(node.code(), node.nameIn(locale)));
        return screens;
    }

    String text(String name, Locale locale) {
        return texts.getMessage("setting." + name, null, locale);
    }

    /** What the option is called: field.taxId.use is called as the field of that screen, "Tax ID". */
    String label(String place, String name, Locale locale) {
        if (!name.startsWith(SettingDeclarations.FIELD)) {
            return text(name, locale);
        }
        String field = name.substring(SettingDeclarations.FIELD.length(), name.lastIndexOf('.'));
        return texts.getMessage("setting." + general(name), new Object[] {text(place + "." + field, locale)}, locale);
    }

    String help(String name, Locale locale) {
        return text((name.startsWith(SettingDeclarations.FIELD) ? general(name) : name) + ".help", locale);
    }

    /** field.taxId.use is explained as field.use: the same for every field. */
    private static String general(String name) {
        return SettingDeclarations.FIELD + name.substring(name.lastIndexOf('.') + 1);
    }

    String blockLabel(String place, Locale locale) {
        return text("block." + place.substring(SettingResolver.BLOCK.length()), locale);
    }
}
