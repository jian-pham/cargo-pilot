package dev.cargopilot.platform.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.ZoneId;

/** A place where users work. Its clock is the one they see. */
@Entity
@Table(schema = "platform")
public class Office extends BaseEntity {
    private String code;
    private String name;

    /** A name such as America/Toronto, never an offset: an offset is wrong for half of the year there. */
    private ZoneId timeZone;

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public ZoneId getTimeZone() {
        return timeZone;
    }
}
