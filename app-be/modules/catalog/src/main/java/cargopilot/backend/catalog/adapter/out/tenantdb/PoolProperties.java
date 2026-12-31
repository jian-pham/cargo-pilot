package cargopilot.backend.catalog.adapter.out.tenantdb;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param startWait the longest the start waits for all databases together; a slower one becomes available by itself later
 * @param connectTimeout for one attempt to open a connection. Requests of a company whose database died wait this long once
 * @param idleTimeout unused connections close after this
 */
@ConfigurationProperties("cargopilot.catalog.pools")
record PoolProperties(Duration startWait, Duration connectTimeout, Duration idleTimeout) {}
