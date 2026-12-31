package cargopilot.backend.platform.application.dto.user;

/** @param most the most active users that the package of the company allows */
public record UserLimitResponse(long active, int most) {}
