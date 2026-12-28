package dev.cargopilot.common.repeat;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param keep how long the same key gets the first answer */
@ConfigurationProperties("cargopilot.repeat")
record RepeatProperties(Duration keep, Duration checkEvery) {}
