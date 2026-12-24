package dev.cargopilot.platform.dto;

/** @param most the most active users that the package of the company allows */
public record UserLimitResponse(long active, int most) {}
