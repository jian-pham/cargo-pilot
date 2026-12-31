package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.i18n.Names;
import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.Locale;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One entry of a choice list. Records keep its code, so that never changes, and one that is used is made inactive instead of deleted. */
@Entity
@Table(schema = "platform")
public class Choice extends BaseEntity {
    @Column(updatable = false)
    private String listCode;

    @Column(updatable = false)
    private String code;

    private String name;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> names;

    private int sortOrder;
    private boolean active = true;

    /** Only a release sets it. */
    @Column(updatable = false)
    private boolean product;

    private String remark;

    protected Choice() {}

    public Choice(String listCode, String code) {
        this.listCode = listCode;
        this.code = code;
    }

    public void change(String name, Map<String, String> names, int sortOrder, boolean active, String remark) {
        this.name = name;
        this.names = names;
        this.sortOrder = sortOrder;
        this.active = active;
        this.remark = remark;
    }

    /** In the language of the caller, or else the main name. */
    public String nameIn(Locale locale) {
        return Names.in(locale, name, names);
    }

    public String getListCode() {
        return listCode;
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

    public int getSortOrder() {
        return sortOrder;
    }

    public boolean isActive() {
        return active;
    }

    public boolean isProduct() {
        return product;
    }

    public String getRemark() {
        return remark;
    }
}
