package dev.cargopilot.catalog.application.dto.program;

import dev.cargopilot.common.rules.Rule;
import dev.cargopilot.common.time.UserTime;

/** @param rule as it was from then on, or null when it was taken away */
public record RuleVersionResponse(int number, UserTime time, String by, Rule rule) {}
