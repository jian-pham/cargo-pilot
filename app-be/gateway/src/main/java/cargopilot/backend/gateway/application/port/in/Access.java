package cargopilot.backend.gateway.application.port.in;

/** What {@link AccessCheck} answers. */
public sealed interface Access {
    /** Needs neither a token nor Redis. */
    record Open() implements Access {}

    record NoSuchPath() implements Access {}

    /** @param reason for the log */
    record TokenRefused(String reason) implements Access {}

    /** Not the token's fault: the application's public keys could not be fetched. */
    record KeysMissing(Exception cause) implements Access {}

    /** The token is good, so it is known who calls. */
    sealed interface OfCaller extends Access {
        Caller caller();
    }

    record Granted(Caller caller) implements OfCaller {}

    record SessionRevoked(Caller caller) implements OfCaller {}

    /** @param reason for the log */
    record RevocationsUnknown(Caller caller, String reason) implements OfCaller {}

    /** @param tenant null for a system administrator */
    record Caller(String tenant, String user) {}
}
