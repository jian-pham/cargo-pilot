package dev.cargopilot.platform.domain.model;

import dev.cargopilot.common.i18n.Names;
import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.common.persistence.StoredAsJson;
import jakarta.persistence.MappedSuperclass;
import java.util.Locale;
import java.util.Map;

/** What every level of the menu, and a control on a screen, has: a code, its names, which the backend owns, and its place among its siblings. */
@MappedSuperclass
public abstract class MenuEntry extends BaseEntity {
    private String code;
    private String name;

    @StoredAsJson
    private Map<String, String> names;

    private int sortOrder;

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    /** By language. One that is missing reads {@link #getName}. */
    public Map<String, String> getNames() {
        return names;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    /** In the language of the caller, or else the main name. */
    public String nameIn(Locale locale) {
        return Names.in(locale, name, names);
    }
}
