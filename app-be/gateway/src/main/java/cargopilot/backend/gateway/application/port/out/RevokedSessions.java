package cargopilot.backend.gateway.application.port.out;

/** The sessions that ended before their access tokens did. */
public interface RevokedSessions {
    /** @throws Unavailable when that cannot be found out */
    boolean contains(String session);

    final class Unavailable extends RuntimeException {
        public Unavailable(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
