package dev.cargopilot.platform.entity;

import dev.cargopilot.common.i18n.Language;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.MappedSuperclass;
import java.util.Locale;

/** What every level of the menu, and a control on a screen, has: a code, its names, which the backend owns, and its place among its siblings. */
@MappedSuperclass
public abstract class MenuEntry extends BaseEntity {
    private String code;
    private String nameEn;
    private String nameVi;
    private int sortOrder;

    public String getCode() {
        return code;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getNameVi() {
        return nameVi;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    /** English unless the caller reads Vietnamese. */
    public String nameIn(Locale locale) {
        return Language.of(locale) == Language.VIETNAMESE ? nameVi : nameEn;
    }
}
