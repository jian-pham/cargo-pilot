package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.MappedSuperclass;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** What every level of the menu, and a control on a screen, has: a code, its names, which the backend owns, and its place among its siblings. */
@MappedSuperclass
public abstract class MenuEntry extends BaseEntity {
    private String code;
    private String name;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> names;

    private int sortOrder;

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
}
