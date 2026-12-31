package cargopilot.backend.catalog.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnTransformer;

/** A value that a system administrator set differently from the product. Apart from the account, so that it is no new version of that. */
@Entity
@Table(schema = "catalog")
public class SystemSetting extends BaseEntity {
    @Column(updatable = false)
    private String name;
    @Column(updatable = false)
    private String loginId;
    /** JSON. */
    @ColumnTransformer(write = "?::jsonb")
    private String value;

    protected SystemSetting() {}

    public SystemSetting(String name, String loginId) {
        this.name = name;
        this.loginId = loginId;
    }

    public String getName() {
        return name;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }
}
