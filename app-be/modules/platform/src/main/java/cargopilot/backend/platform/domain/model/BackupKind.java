package cargopilot.backend.platform.domain.model;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

/** How often a backup is made, and how many are kept. */
public enum BackupKind {
    WEEK(8) {
        @Override
        public LocalDate lastEnded(LocalDate today) {
            return today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).minusWeeks(1);
        }
    },
    MONTH(12) {
        @Override
        public LocalDate lastEnded(LocalDate today) {
            return today.withDayOfMonth(1).minusMonths(1);
        }
    };

    private final int kept;

    BackupKind(int kept) {
        this.kept = kept;
    }

    public int kept() {
        return kept;
    }

    /** The first day of the period that ended last. */
    public abstract LocalDate lastEnded(LocalDate today);
}
