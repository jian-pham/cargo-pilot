package cargopilot.backend.common.tenancy;

/**
 * Declared as a bean by each module: the database schema it owns. Its migrations live in
 * db/migration/{name}, with a history of their own, so the module can leave with its tables.
 */
public record ModuleSchema(String name) {}
