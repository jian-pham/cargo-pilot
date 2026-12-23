package dev.cargopilot.platform.entity;

import dev.cargopilot.common.i18n.Language;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.Locale;

/** A screen. The backend owns its names; a user sees it when the role holds its permission. */
@Entity
@Table(schema = "platform")
public class Program extends BaseEntity {
    private String code;
    private String path;
    private String permission;
    private String nameEn;
    private String nameVi;
    private int sortOrder;

    public String getCode() {
        return code;
    }

    public String getPath() {
        return path;
    }

    /** English unless the caller reads Vietnamese. */
    public String nameIn(Locale locale) {
        return Language.of(locale) == Language.VIETNAMESE ? nameVi : nameEn;
    }
}
