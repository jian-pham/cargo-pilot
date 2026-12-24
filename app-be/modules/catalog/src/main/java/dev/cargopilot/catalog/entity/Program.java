package dev.cargopilot.catalog.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.platform.api.NeededPrograms;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** A screen that is built. The rows follow the code, so migrations add them. */
@Entity
@Table(schema = "catalog")
public class Program extends BaseEntity {
    private String code;
    /** The names of the product. What the system administrator calls it is a {@link MenuSetting}. */
    private String nameEn;
    private String nameVi;
    /** Whether a package has to have it. Every company has the others. */
    private boolean sold;
    /** False: turned off for every company. */
    private boolean active;

    protected Program() {}

    public String getCode() {
        return code;
    }

    public String getNameEn() {
        return nameEn;
    }

    public String getNameVi() {
        return nameVi;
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
