package cargopilot.backend.platform.application.dto.user;

import java.time.ZoneId;

/** One right of a user, with the user's office. {@code permission} is null in the only row of a user who has none. */
public record UserRight(String office, ZoneId zone, String permission, String program) {}
