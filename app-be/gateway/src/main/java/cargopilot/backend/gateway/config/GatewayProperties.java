package cargopilot.backend.gateway.config;

import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param openPaths exact paths that need neither a token nor Redis */
@ConfigurationProperties("cargopilot.gateway")
public record GatewayProperties(String backendUrl, String jwksUrl, Set<String> openPaths) {}
