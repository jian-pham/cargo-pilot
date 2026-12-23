package dev.cargopilot.platform.auth;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("cargopilot.token")
record TokenProperties(Duration accessTtl, Duration refreshTtl) {}
