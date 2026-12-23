package dev.cargopilot.common.security;

/** Names of our own claims in an access token. The side that signs and the side that reads must agree on them. */
public final class TokenClaims {
    public static final String TENANT = "tenant";
    public static final String NAME = "name";
    public static final String OFFICE = "office";
    /** The name OpenID Connect gives it. */
    public static final String TIME_ZONE = "zoneinfo";
    public static final String PERMISSIONS = "permissions";

    private TokenClaims() {}
}
