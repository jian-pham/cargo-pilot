package cargopilot.backend.common.history.adapter.persistence;

import cargopilot.backend.common.history.config.HistoryProperties;
import cargopilot.backend.common.tenancy.TenantContext;
import cargopilot.backend.common.tenancy.port.TenantRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Makes the tables of the coming months and drops those of old actions, in every company's database. Nothing depends on its
 * being on time: a row without a month of its own goes to the default table, and is moved out of it here.
 */
@Component
class HistoryMonths {
    private static final Logger log = LoggerFactory.getLogger(HistoryMonths.class);

    private final JdbcClient jdbc;
    private final TenantRegistry tenants;
    private final HistoryProperties properties;

    HistoryMonths(JdbcClient jdbc, TenantRegistry tenants, HistoryProperties properties) {
        this.jdbc = jdbc;
        this.tenants = tenants;
        this.properties = properties;
    }

    @Scheduled(fixedDelayString = "${cargopilot.history.check-every}")
    void run() {
        for (String tenant : tenants.available()) {
            try {
                TenantContext.call(tenant, () -> {
                    jdbc.sql("select common.add_history_months(?)").param(properties.monthsAhead()).query((row, n) -> 0).list();
                    jdbc.sql("select common.drop_old_activities(?)").param(properties.keepActions()).query((row, n) -> 0).list();
                    return null;
                });
            } catch (RuntimeException e) {
                log.warn("The months of the history of {} were not looked after, will retry: {}", tenant, e.getMessage());
            }
        }
    }
}
