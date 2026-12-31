package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.platform.api.ButtonSettings;
import cargopilot.backend.platform.api.NeededPrograms;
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
    /** What everything knows it by. One of the product never changes. */
    private String code;
    /** The code that is shown instead, or null. */
    private String alias;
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

    /** What the address shows instead of the code, such as partners. Null without one. */
    private String url;

    /** Null while all are as the page brings them. */
    @JdbcTypeCode(SqlTypes.JSON)
    private ButtonSettings buttons;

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
        this.alias = null;
        this.sortOrder = sortOrder;
    }

    public String getAlias() {
        return alias;
    }

    /** @param alias its own code or null for none */
    public void setAlias(String alias) {
        this.alias = code.equals(alias) ? null : alias;
    }

    /** What everyone reads as its code. */
    public String getShownCode() {
        return alias == null ? code : alias;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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

    public ButtonSettings getButtons() {
        return buttons == null ? ButtonSettings.NONE : buttons;
    }

    public void setButtons(ButtonSettings buttons) {
        this.buttons = ButtonSettings.NONE.equals(buttons) ? null : buttons;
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
