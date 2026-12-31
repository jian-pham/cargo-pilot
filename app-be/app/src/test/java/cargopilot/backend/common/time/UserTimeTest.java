package cargopilot.backend.common.time;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class UserTimeTest {
    record Request(Instant sentAt, LocalDate dueDate) {}

    private final JsonMapper json = JsonMapper.builder().addModule(new EpochModule()).build();

    @Test
    void oneOfficeHasTwoOffsetsInAYear() {
        var toronto = ZoneId.of("America/Toronto");
        assertThat(UserTime.of(Instant.parse("2026-01-15T12:00:00Z"), toronto).local()).hasToString("2026-01-15T07:00-05:00");
        assertThat(UserTime.of(Instant.parse("2026-07-15T12:00:00Z"), toronto).local()).hasToString("2026-07-15T08:00-04:00");
    }

    @Test
    void theOffsetIsTheOneOfThatMoment() {
        var winter = Instant.parse("2026-01-15T12:00:00.123Z");
        var summer = Instant.parse("2026-07-15T12:00:00.123Z");
        assertThat(UserTime.of(winter, ZoneId.of("Asia/Ho_Chi_Minh")).offset()).isEqualTo("+07:00");
        assertThat(UserTime.of(winter, ZoneId.of("Asia/Shanghai")).offset()).isEqualTo("+08:00");
        assertThat(UserTime.of(winter, ZoneId.of("America/Toronto")).offset()).isEqualTo("-05:00");
        assertThat(UserTime.of(summer, ZoneId.of("America/Toronto")).offset()).isEqualTo("-04:00");
        assertThat(UserTime.of(summer, ZoneId.of("UTC")).offset()).isEqualTo("+00:00");
    }

    @Test
    void aRequestCarriesMillisecondsAndADateStaysADate() {
        var request = new Request(Instant.parse("2026-07-15T12:00:00.123Z"), LocalDate.parse("2026-12-23"));
        String text = "{\"sentAt\":1784116800123,\"dueDate\":\"2026-12-23\"}";
        assertThat(json.readTree(json.writeValueAsString(request))).isEqualTo(json.readTree(text));
        assertThat(json.readValue(text, Request.class)).isEqualTo(request);
        assertThatThrownBy(() -> json.readValue("{\"sentAt\":\"2026-07-15T12:00\"}", Request.class)).isInstanceOf(Exception.class);
    }

    @Test
    void workWithoutAUserIsInUtc() {
        assertThat(UserZone.current().getId()).isEqualTo("Z");
    }
}
