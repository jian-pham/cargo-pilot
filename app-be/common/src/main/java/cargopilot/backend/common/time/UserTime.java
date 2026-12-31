package cargopilot.backend.common.time;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;

/**
 * A moment, as every answer shows it. {@code epoch} is in milliseconds, to compare and sort. {@code local} is the
 * clock in the office of the user, ready to show. {@code zone} says which clock that is, and {@code offset} how far it
 * was from UTC at that moment, such as +07:00. A zone with summer time has two offsets in a year.
 */
public record UserTime(long epoch, OffsetDateTime local, String zone, String offset) {
    /** Unlike the text of ZoneOffset, writes UTC as +00:00 and not as Z. */
    private static final DateTimeFormatter OFFSET = DateTimeFormatter.ofPattern("xxx");

    public static UserTime of(Instant moment, ZoneId zone) {
        var local = moment.truncatedTo(ChronoUnit.MILLIS).atZone(zone).toOffsetDateTime();
        return new UserTime(moment.toEpochMilli(), local, zone.getId(), OFFSET.format(local));
    }
}
