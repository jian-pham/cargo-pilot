package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.i18n.Language;
import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.Locale;

/** A button of a program. Migrations add the rows, here and in platform, and the application compares the two. */
@Entity
@Table(schema = "catalog")
public class ProgramControl extends BaseEntity {
    private String programCode;
    /** The permission, such as partner:write. */
    private String code;
    private String nameEn;
    private String nameVi;
    private int sortOrder;

    protected ProgramControl() {}

    public String getProgramCode() {
        return programCode;
    }

    public String getCode() {
        return code;
    }

    /** English unless the reader reads Vietnamese. */
    public String nameIn(Locale locale) {
        return Language.of(locale) == Language.VIETNAMESE ? nameVi : nameEn;
    }

    public int getSortOrder() {
        return sortOrder;
    }
}
