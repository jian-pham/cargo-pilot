package cargopilot.backend.catalog.application.dto.tenant;

/** A stored connection. There is no field for the password, encrypted or not. */
public record ConnectionResponse(String host, int port, String databaseName, String username, int poolSize) {}
