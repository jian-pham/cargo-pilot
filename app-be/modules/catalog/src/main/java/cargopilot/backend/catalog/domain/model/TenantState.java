package cargopilot.backend.catalog.domain.model;

/** PREPARING to ACTIVE, then ACTIVE and SUSPENDED in turn, and CLOSED at the end. Only an active company is served. */
public enum TenantState { PREPARING, ACTIVE, SUSPENDED, CLOSED }
