package cargopilot.backend.platform.api;

/** @param expiresIn seconds */
public record AccessToken(String value, long expiresIn) {
    /** A record prints every field by itself; the token must not reach a log that way. */
    @Override
    public String toString() {
        return "an access token";
    }
}
