package cargopilot.backend.common.time;

import java.time.Instant;

/**
 * From a moment as it is stored to the clock of the user. A mapper that lists this in {@code uses} applies it to
 * every field that is an Instant in the entity and a UserTime in the answer.
 */
public final class TimeMapper {
    private TimeMapper() {}

    public static UserTime toUserTime(Instant moment) {
        return moment == null ? null : UserTime.of(moment, UserZone.current());
    }
}
