package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.platform.api.NeededPrograms;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A screen that is built. The rows follow the code, so migrations add them. */
@Entity
@Table(schema = "catalog")
public class Program extends BaseEntity {
    private String code;
    /** The main name of the product. What the system administrator calls it is a {@link MenuSetting}. */
    private String name;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> names;

    /** Whether a package has to have it. Every company has the others. */
    private boolean sold;
    /** False: turned off for every company. */
    private boolean active;

    protected Program() {}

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

    public boolean isSold() {
        return sold;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    /** It cannot be turned off. */
    public boolean isFixed() {
        return NeededPrograms.contains(code);
    }
}
