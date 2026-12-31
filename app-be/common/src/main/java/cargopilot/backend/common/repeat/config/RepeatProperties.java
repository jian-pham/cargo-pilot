package cargopilot.backend.common.repeat.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param keep how long the same key gets the first answer */
@ConfigurationProperties("cargopilot.repeat")
public record RepeatProperties(Duration keep, Duration checkEvery) {}
