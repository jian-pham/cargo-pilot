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
    /** The main name. What the menu calls it is a {@link MenuSetting}. */
    private String name;

    /** Those of the release. Nobody changes them here: other names belong to the menu. */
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
    private Integer sortOrder;

    /** Which page of the frontend it opens, such as modules/master/partner. Null without one. */
    private String page;
    /** What the address shows instead of the code, such as partners. Null without one. */
    private String url;

    protected Program() {}

    /**
     * One that the system administrator adds. Only a package gives it to a company.
     *
     * @param names those that the product has for a code that it reserves, else none
     */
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

    /** Another code, at this place in the group that it names. */
    public void rename(String code, int sortOrder) {
        this.code = code;
        this.sortOrder = sortOrder;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPage() {
        return page;
    }

    /** @param page empty or null for none */
    public void setPage(String page) {
        this.page = page == null || page.isEmpty() ? null : page;
    }

    public String getUrl() {
        return url;
    }

    /** @param url empty or null for none */
    public void setUrl(String url) {
        this.url = url == null || url.isEmpty() ? null : url;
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
