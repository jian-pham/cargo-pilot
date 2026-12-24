package dev.cargopilot.master.entity;

import dev.cargopilot.common.persistence.BaseEntity;
import dev.cargopilot.master.constant.LocationKind;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.EnumSet;
import java.util.Set;

@Entity
@Table(schema = "master")
public class Location extends BaseEntity {
    private String code;
    private String name;
    private String country;
    private boolean seaport;
    private boolean airport;
    private boolean inland;
    private String timeZone;
    private boolean active = true;

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCountry() {
        return country;
    }

    public void setCountry(String country) {
        this.country = country;
    }

    public Set<LocationKind> getKinds() {
        var kinds = EnumSet.noneOf(LocationKind.class);
        if (seaport) {
            kinds.add(LocationKind.SEAPORT);
        }
        if (airport) {
            kinds.add(LocationKind.AIRPORT);
        }
        if (inland) {
            kinds.add(LocationKind.INLAND);
        }
        return kinds;
    }

    public void setKinds(Set<LocationKind> kinds) {
        seaport = kinds.contains(LocationKind.SEAPORT);
        airport = kinds.contains(LocationKind.AIRPORT);
        inland = kinds.contains(LocationKind.INLAND);
    }

    public String getTimeZone() {
        return timeZone;
    }

    public void setTimeZone(String timeZone) {
        this.timeZone = timeZone;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
