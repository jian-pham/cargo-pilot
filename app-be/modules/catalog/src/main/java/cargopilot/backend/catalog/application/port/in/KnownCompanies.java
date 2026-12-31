package cargopilot.backend.catalog.application.port.in;

import java.time.ZoneId;

/** What the catalog knows of each company, from memory. Null for a company that nobody knows. */
public interface KnownCompanies {
    String nameOf(String tenant);

    ZoneId zoneOf(String tenant);

    String currencyOf(String tenant);
}
