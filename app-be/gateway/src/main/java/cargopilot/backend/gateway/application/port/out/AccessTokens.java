package cargopilot.backend.gateway.application.port.out;

import java.util.List;

/** Reads the access tokens that the application gives out. */
public interface AccessTokens {
    /** For the users of a company. */
    String AUDIENCE = "cargopilot-api";
    String SYSTEM_AUDIENCE = "cargopilot-system";

    /**
     * @throws Refused when it is not a token of ours that still counts
     * @throws KeysMissing when that cannot be found out
     */
    Token read(String token);

    /** @param tenant null for a system administrator */
    record Token(List<String> audience, String tenant, String user, String session) {}

    final class Refused extends RuntimeException {
        public Refused(String message, Throwable cause) {
            super(message, cause);
        }
    }

    final class KeysMissing extends RuntimeException {
        private final Exception failure;

        public KeysMissing(Exception failure) {
            super(failure);
            this.failure = failure;
        }

        public Exception failure() {
            return failure;
        }
    }
}
