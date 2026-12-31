package cargopilot.backend.catalog.domain.model;

import org.springframework.context.MessageSourceResolvable;

/**
 * Why a company's database could not be used, as far as anybody is told. What the driver says goes to the log only: it
 * would let a caller explore the network of the server. As a value of a refusal it is written in the caller's language.
 */
public enum ConnectionFailure implements MessageSourceResolvable {
    NOT_REACHABLE("notReachable"),
    SIGN_IN_REFUSED("signInRefused"),
    DATABASE_MISSING("databaseMissing"),
    NO_RIGHT_TO_CREATE("noRightToCreate"),
    /** Anything else, such as a migration that failed or a password that cannot be decrypted. */
    OTHER("other");

    private final String key;

    ConnectionFailure(String key) {
        this.key = "connection." + key;
    }

    @Override
    public String[] getCodes() {
        return new String[] {key};
    }
}
