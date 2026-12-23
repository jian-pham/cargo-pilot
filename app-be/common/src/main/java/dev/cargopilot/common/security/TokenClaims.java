package dev.cargopilot.common.security;

/** Names of the claims in an access token that are not registered. The side that signs and the side that reads must agree on them. */
public final class TokenClaims {
    public static final String TENANT = "tenant";
    /** The session, by which a token is revoked. The gateway reads it. */
    public static final String SESSION = "sid";
    /** The program that asked for the token, RFC 9068. */
    public static final String CLIENT = "client_id";
    public static final String NAME = "name";
    public static final String OFFICE = "office";
    /** The name OpenID Connect gives it. */
    public static final String TIME_ZONE = "zoneinfo";
    public static final String PERMISSIONS = "permissions";

    private TokenClaims() {}
}
