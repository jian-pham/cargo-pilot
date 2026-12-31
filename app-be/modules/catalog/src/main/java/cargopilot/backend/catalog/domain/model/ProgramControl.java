package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.Locale;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A button of a program. Migrations add those of the product, here and in platform, and the application compares the two. */
@Entity
@Table(schema = "catalog")
public class ProgramControl extends BaseEntity {
    private String programCode;
    /** The permission, such as partner:write. */
    private String code;
    private String name;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> names;

    private int sortOrder;

    protected ProgramControl() {}

    /** Of a program that the system administrator added. */
    public ProgramControl(String programCode, String code) {
        this.programCode = programCode;
        this.code = code;
    }

    public void set(String name, Map<String, String> names, int sortOrder) {
        this.name = name;
        this.names = names;
        this.sortOrder = sortOrder;
    }

    /** When the code of the program changed. */
    public void setProgramCode(String programCode) {
        this.programCode = programCode;
    }

    public String getProgramCode() {
        return programCode;
    }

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

    /** In the language of the reader, or else the main name. */
    public String nameIn(Locale locale) {
        return Names.in(locale, name, names);
    }

    public int getSortOrder() {
        return sortOrder;
    }
}
