package cargopilot.backend.platform.api;

import java.time.Instant;

/** @param link lets its holder choose the password of an administrator, once */
public record AdministratorLink(String link, Instant expiresAt) {
    /** A record prints every field by itself; the link must not reach a log that way. */
    @Override
    public String toString() {
        return "a link until " + expiresAt;
    }
}
