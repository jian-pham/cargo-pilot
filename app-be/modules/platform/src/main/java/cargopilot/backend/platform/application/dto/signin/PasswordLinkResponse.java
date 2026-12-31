package cargopilot.backend.platform.application.dto.signin;

import cargopilot.backend.common.time.UserTime;

/** The only answer that ever has the link. */
public record PasswordLinkResponse(String link, UserTime expiresAt) {
    /** A record prints every field by itself; the link must not reach a log that way. */
    @Override
    public String toString() {
        return "a link until " + expiresAt;
    }
}
