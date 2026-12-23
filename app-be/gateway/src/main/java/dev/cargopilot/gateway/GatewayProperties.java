package dev.cargopilot.gateway;

import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** @param openPaths exact paths that need neither a token nor Redis */
@ConfigurationProperties("cargopilot.gateway")
record GatewayProperties(String backendUrl, String jwksUrl, Set<String> openPaths) {}
