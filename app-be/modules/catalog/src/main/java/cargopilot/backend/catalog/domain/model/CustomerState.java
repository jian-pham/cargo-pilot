package cargopilot.backend.catalog.domain.model;

/** Suspending a customer suspends its active companies. Activating it wakes none of them. */
public enum CustomerState { ACTIVE, SUSPENDED }
