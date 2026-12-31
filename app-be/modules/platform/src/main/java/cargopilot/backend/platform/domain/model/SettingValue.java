package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.history.RecordCode;
import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnTransformer;

/** A value that differs from the product, of the company or of one user. */
@Entity
@Table(schema = "platform")
public class SettingValue extends BaseEntity {
    /** Such as GENERAL, block:list, MDM_CMP_PTN, popup:party-picker or MDM_CMP_PTN/popup:party-picker. */
    @RecordCode
    private String place;
    private String name;
    /** Null for the company. */
    private String loginId;
    /** JSON. */
    @ColumnTransformer(write = "?::jsonb")
    private String value;
    private boolean locked;

    protected SettingValue() {}

    public SettingValue(String place, String name, String loginId) {
        this.place = place;
        this.name = name;
        this.loginId = loginId;
    }

    public String getPlace() {
        return place;
    }

    public String getName() {
        return name;
    }

    public String getLoginId() {
        return loginId;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }

    public boolean isLocked() {
        return locked;
    }

    public void setLocked(boolean locked) {
        this.locked = locked;
    }
}
