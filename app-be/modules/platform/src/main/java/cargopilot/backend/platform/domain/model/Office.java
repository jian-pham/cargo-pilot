package cargopilot.backend.platform.domain.model;

import cargopilot.backend.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.ZoneId;

/** A place where users work. Its clock is the one they see. */
@Entity
@Table(schema = "platform")
public class Office extends BaseEntity {
    /** The code of the one every company starts with. */
    public static final String FIRST = "MAIN";

    private String code;
    private String name;

    /** A name such as America/Toronto, never an offset: an offset is wrong for half of the year there. */
    private ZoneId timeZone;
    /** Never deleted, because records name it. Nobody can be put in an inactive one. */
    private boolean active = true;

    protected Office() {}

    public Office(String code, String name, ZoneId timeZone) {
        this.code = code;
        this.name = name;
        this.timeZone = timeZone;
    }

    public void change(String name, ZoneId timeZone, boolean active) {
        this.name = name;
        this.timeZone = timeZone;
        this.active = active;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public boolean isActive() {
        return active;
    }

    /** Nobody changed it since a migration made it. */
    public boolean isUntouched() {
        return getVersion() == 0;
    }

    public void setTimeZone(ZoneId timeZone) {
        this.timeZone = timeZone;
    }

    public ZoneId getTimeZone() {
        return timeZone;
    }
}
