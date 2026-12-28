package dev.cargopilot.catalog.application.service.subscription;

import dev.cargopilot.catalog.domain.model.Subscription;
import java.time.LocalDate;

/** One subscription of a company, for the audit log. */
record PeriodFacts(String packageCode, LocalDate startsOn, LocalDate endsOn) {
    static PeriodFacts of(Subscription subscription) {
        return new PeriodFacts(subscription.getSubscribed().getCode(), subscription.getStartsOn(), subscription.getEndsOn());
    }
}
