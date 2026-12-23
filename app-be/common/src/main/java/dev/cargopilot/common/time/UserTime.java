package dev.cargopilot.common.time;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/**
 * A moment, as every answer shows it. {@code epoch} is in milliseconds, to compare and sort. {@code local} is the
 * clock in the office of the user, ready to show. {@code zone} says which clock that is.
 */
public record UserTime(long epoch, OffsetDateTime local, String zone) {
    public static UserTime of(Instant moment, ZoneId zone) {
        return new UserTime(moment.toEpochMilli(), moment.truncatedTo(ChronoUnit.MILLIS).atZone(zone).toOffsetDateTime(), zone.getId());
    }
}
