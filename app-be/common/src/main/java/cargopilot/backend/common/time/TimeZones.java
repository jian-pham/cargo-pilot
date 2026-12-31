package cargopilot.backend.common.time;

import java.time.ZoneId;
import java.util.Optional;

/** Which time zones may be chosen: the names of places, never an offset, which knows no summer time (ADR 0014). */
public final class TimeZones {
    /** Offsets with a name, such as Etc/GMT+5. */
    private static final String FIXED_OFFSETS = "Etc/GMT";

    private TimeZones() {}

    /** Empty for an offset, and for a name that does not exist. */
    public static Optional<ZoneId> find(String name) {
        return ZoneId.getAvailableZoneIds().contains(name) && !name.startsWith(FIXED_OFFSETS) ? Optional.of(ZoneId.of(name)) : Optional.empty();
    }
}
