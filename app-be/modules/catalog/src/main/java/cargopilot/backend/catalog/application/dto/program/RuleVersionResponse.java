package cargopilot.backend.catalog.application.dto.program;

import cargopilot.backend.common.rules.Rule;
import cargopilot.backend.common.time.UserTime;

/** @param rule as it was from then on, or null when it was taken away */
public record RuleVersionResponse(int number, UserTime time, String by, Rule rule) {}
