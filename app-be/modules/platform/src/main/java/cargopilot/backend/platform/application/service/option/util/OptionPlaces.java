package cargopilot.backend.platform.application.service.option.util;

import cargopilot.backend.common.i18n.Languages;
import cargopilot.backend.common.security.PackageCheck;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.application.dto.option.NamedColumn;
import cargopilot.backend.platform.application.service.menu.CompanyMenu;
import cargopilot.backend.platform.domain.model.Setting;
import cargopilot.backend.platform.domain.model.SettingDeclarations;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import org.springframework.context.MessageSource;
import org.springframework.stereotype.Component;

/** Where a company can set an option, and how both are called. */
@Component
public class OptionPlaces {
    private final SettingDeclarations declared;
    private final PackageCheck packages;
    private final CompanyMenu menu;
    private final MessageSource texts;
    private final Languages languages;

    OptionPlaces(SettingDeclarations declared, PackageCheck packages, CompanyMenu menu, MessageSource texts, Languages languages) {
        this.declared = declared;
        this.packages = packages;
        this.menu = menu;
        this.texts = texts;
        this.languages = languages;
    }

    /** Whatever the company bought. */
    public Optional<Setting> find(String place, String name) {
        var screen = declared.places().get(place);
        if (screen != null) {
            return screen.uses().stream().map(block -> declared.blocks().get(block).get(name)).filter(Objects::nonNull).findFirst()
                    .or(() -> Optional.ofNullable(screen.settable().get(name)));
        }
        return place.startsWith(SettingResolver.BLOCK)
                ? Optional.ofNullable(declared.blocks().getOrDefault(place.substring(SettingResolver.BLOCK.length()), Map.of()).get(name)) : Optional.empty();
    }

    /** Empty also for a screen that the package of the company does not have. */
    public Optional<Setting> find(String place, String name, String tenant) {
        return declared.places().containsKey(place) && !packages.shows(tenant, place) ? Optional.empty() : find(place, name);
    }

    /** The names of all screens with something to set, by code, as the company calls them and in the order of its menu. */
    public Map<String, String> screens(Locale locale) {
        var screens = programs(locale);
        screens.keySet().retainAll(declared.places().keySet());
        return screens;
    }

    /** The names of all programs in the menu, by code, as the company calls them and in the order of its menu. */
    public Map<String, String> programs(Locale locale) {
        var programs = new LinkedHashMap<String, String>();
        menu.now().inOrder().stream().filter(node -> node.kind() == MenuKind.PROGRAM).forEach(node -> programs.put(node.code(), node.nameIn(locale)));
        return programs;
    }

    String text(String name, Locale locale) {
        return texts.getMessage("setting." + name, null, locale);
    }

    /**
     * What the option is called: field.taxId.use is called as the field of that screen, "Tax ID".
     *
     * @param company what it stored, for the names that it gave
     */
    public String label(String place, String name, SettingResolver company, Locale locale) {
        String field;
        if (name.startsWith(SettingDeclarations.LABEL)) {
            field = name.substring(SettingDeclarations.LABEL.length());
        } else if (name.startsWith(SettingDeclarations.FIELD)) {
            field = name.substring(SettingDeclarations.FIELD.length(), name.lastIndexOf('.'));
        } else {
            return text(name, locale);
        }
        return texts.getMessage("setting." + general(name), new Object[] {fieldName(place, field, company, locale)}, locale);
    }

    /** "VAT number (Tax ID)": ours too, because the name that the company gave can mislead. */
    private String fieldName(String place, String field, SettingResolver company, Locale locale) {
        String ours = text(place + "." + field, locale);
        String theirs = company.labels(place, locale).getOrDefault(field, ours);
        return theirs.equals(ours) ? ours : theirs + " (" + ours + ")";
    }

    /** What a company can arrange on a screen, in the order of the product. */
    public List<NamedColumn> columns(String place, SettingResolver company, Locale locale) {
        return declared.places().get(place).columns().entrySet().stream()
                .map(column -> new NamedColumn(column.getKey(), fieldName(place, column.getKey(), company, locale), column.getValue().fixed())).toList();
    }

    /** Our name in every language. @param name of the option, such as label.taxId */
    Map<String, String> ourNames(String place, String name) {
        var names = new LinkedHashMap<String, String>();
        String field = name.substring(SettingDeclarations.LABEL.length());
        languages.supported().forEach(language -> names.put(language.code(), text(place + "." + field, language.locale())));
        return names;
    }

    String help(String name, Locale locale) {
        return text(general(name) + ".help", locale);
    }

    /** field.taxId.use is explained as field.use, and label.taxId as label: the same for every field. */
    private static String general(String name) {
        if (name.startsWith(SettingDeclarations.LABEL)) {
            return "label";
        }
        return name.startsWith(SettingDeclarations.FIELD) ? SettingDeclarations.FIELD + name.substring(name.lastIndexOf('.') + 1) : name;
    }

    public String blockLabel(String place, Locale locale) {
        return text("block." + place.substring(SettingResolver.BLOCK.length()), locale);
    }
}
