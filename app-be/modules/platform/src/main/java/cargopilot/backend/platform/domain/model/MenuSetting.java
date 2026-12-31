package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import cargopilot.backend.platform.api.MenuKind;
import cargopilot.backend.platform.api.MenuValues;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** How this company's menu differs from the standard in one entry, or an area or group of its own. Null: as the standard. */
@Entity
@Table(schema = "platform")
public class MenuSetting extends BaseEntity {
    @Column(updatable = false)
    @Enumerated(EnumType.STRING)
    private MenuKind kind;

    @Column(updatable = false)
    private String code;

    private String parentCode;
    private String name;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> names;

    private String icon;
    private Integer sortOrder;
    private Boolean hidden;

    protected MenuSetting() {}

    public MenuSetting(MenuKind kind, String code) {
        this.kind = kind;
        this.code = code;
    }

    public void set(MenuValues values) {
        parentCode = values.parentCode();
        name = values.name();
        names = values.names();
        icon = values.icon();
        sortOrder = values.sortOrder();
        hidden = values.hidden();
    }

    public MenuValues values() {
        return new MenuValues(kind, code, parentCode, name, names, icon, sortOrder, hidden);
    }
}
