package cargopilot.backend.platform.application.dto.user;

import cargopilot.backend.common.time.UserTime;

/** With the link by which the user chooses a password. No later answer has it. */
public record UserCreated(UserResponse user, String link, UserTime expiresAt) {
    /** A record prints every field by itself; the link must not reach a log that way. */
    @Override
    public String toString() {
        return "user " + user.loginId() + " with a link until " + expiresAt;
    }
}
