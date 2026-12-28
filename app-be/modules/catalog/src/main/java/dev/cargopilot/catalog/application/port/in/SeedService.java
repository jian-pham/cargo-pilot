package dev.cargopilot.catalog.application.port.in;

import dev.cargopilot.catalog.application.dto.tenant.DatabaseConnection;
import java.util.Map;

/** Development only: gives the seeded companies their connections. */
public interface SeedService {
    /** @param wanted by the code of the company. A password is encrypted again only when it, the user or the key changed */
    void connect(Map<String, DatabaseConnection> wanted);
}
