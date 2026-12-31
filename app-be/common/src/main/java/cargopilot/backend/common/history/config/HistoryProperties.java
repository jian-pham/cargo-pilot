package cargopilot.backend.common.history.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param monthsAhead how many coming months always have their table
 * @param keepActions months for which actions are kept, at least. Changes are kept as long as their record
 * @param checkEvery how often both are looked after
 */
@ConfigurationProperties("cargopilot.history")
public record HistoryProperties(int monthsAhead, int keepActions, Duration checkEvery) {
    public HistoryProperties {
        if (monthsAhead < 1 || keepActions < 1) {
            throw new IllegalStateException("cargopilot.history: months-ahead and keep-actions must be at least 1");
        }
    }
}
