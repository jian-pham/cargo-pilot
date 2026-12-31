package cargopilot.backend.platform.application.dto.activity;

import cargopilot.backend.common.history.ActivityAction;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;

/**
 * Which actions a list shows. What is absent or empty does not matter.
 *
 * @param from the first day, on the clock of the reader's office
 * @param to the last day, included
 * @param result {@code done}, {@code refused}, or the code of a refusal such as {@code staleVersion}
 */
public record ActivityFilter(@DateTimeFormat(iso = ISO.DATE) LocalDate from, @DateTimeFormat(iso = ISO.DATE) LocalDate to,
        @Size(max = 50) String loginId, @Size(max = 30) String screen, ActivityAction action, @Size(max = 60) String result) {
    private static final int FIRST_YEAR = 2000;
    private static final int LAST_YEAR = 2999;

    public ActivityFilter {
        loginId = orNull(loginId);
        screen = orNull(screen);
        result = orNull(result);
    }

    /** Beyond them lie days that no calendar of a company has and the database cannot compare. */
    @AssertTrue
    boolean isInRange() {
        return isPossible(from) && isPossible(to);
    }

    private static boolean isPossible(LocalDate day) {
        return day == null || day.getYear() >= FIRST_YEAR && day.getYear() <= LAST_YEAR;
    }

    private static String orNull(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }
}
