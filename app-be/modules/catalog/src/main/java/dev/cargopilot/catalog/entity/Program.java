package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.platform.api.NeededPrograms;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A screen. Migrations add those that are built, and the system administrator adds others before a release brings them. */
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

    /** Added by the system administrator. No company's database has it. */
    @Column(updatable = false)
    private boolean own;

    /** The place in its group. Null for one of the product, which has it in each company's database. */
    @Column(updatable = false)
    private Integer sortOrder;

    protected Program() {}

    /** One that the system administrator adds. Only a package gives it to a company. */
    public Program(String code, String name, Map<String, String> names, int sortOrder) {
        this.code = code;
        this.name = name;
        this.names = names;
        this.sortOrder = sortOrder;
        this.sold = true;
        this.active = true;
        this.own = true;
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

    public boolean isSold() {
        return sold;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public boolean isOwn() {
        return own;
    }

    public Integer getSortOrder() {
        return sortOrder;
    }

    /** It cannot be turned off. */
    public boolean isFixed() {
        return NeededPrograms.contains(code);
    }
}
