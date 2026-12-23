package dev.cargopilot.common.tenancy;

import java.sql.Connection;
import java.util.Set;

/** What common needs to know about companies. The catalog module supplies it; common never looks inside. */
public interface TenantRegistry {
    /** False for an unknown company, a suspended one, and null: none of them may be served. */
    boolean isActive(String tenant);

    /** What the company is called today, or null when it is unknown. */
    String nameOf(String tenant);

    Set<String> active();

    /** The active companies whose database answered last time. */
    Set<String> available();

    /** @throws TenantUnavailableException when the company is not active or its database cannot be reached */
    Connection connect(String tenant);
}
