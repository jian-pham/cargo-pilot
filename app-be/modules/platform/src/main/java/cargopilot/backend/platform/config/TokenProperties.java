package cargopilot.backend.platform.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("cargopilot.token")
public record TokenProperties(Duration accessTtl, Duration refreshTtl) {}
