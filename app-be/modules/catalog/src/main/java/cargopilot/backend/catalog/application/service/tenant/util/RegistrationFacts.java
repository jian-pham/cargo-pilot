package cargopilot.backend.catalog.application.service.tenant.util;

import cargopilot.backend.catalog.domain.model.Subscription;
import cargopilot.backend.catalog.domain.model.Tenant;
import cargopilot.backend.catalog.domain.model.TenantDatabase;
import java.time.LocalDate;

/** Everything that a new company begins with, for the audit log. */
public record RegistrationFacts(String name, String customerCode, String country, String currency, String timeZone, String language,
        String packageCode, LocalDate startsOn, LocalDate endsOn, String host, int port, String databaseName, String username, String keyId, int poolSize) {
    public static RegistrationFacts of(Tenant t, Subscription s, TenantDatabase d) {
        return new RegistrationFacts(t.getName(), t.getCustomer().getCode(), t.getCountry(), t.getCurrency(), t.getTimeZone(), t.getLanguage(),
                s.getSubscribed().getCode(), s.getStartsOn(), s.getEndsOn(),
                d.getHost(), d.getPort(), d.getDatabaseName(), d.getUsername(), d.getPassword().keyId(), d.getPoolSize());
    }
}
