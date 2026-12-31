package cargopilot.backend.common.logging.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** From these durations on, a step or a statement is reported even when the flow is not logged. */
@ConfigurationProperties("cargopilot.logging")
public record LoggingProperties(Duration slowStep, Duration slowSql) {}
