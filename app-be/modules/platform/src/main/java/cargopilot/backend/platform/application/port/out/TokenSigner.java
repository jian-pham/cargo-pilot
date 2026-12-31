package cargopilot.backend.platform.application.port.out;

import cargopilot.backend.platform.api.AccessToken;
import java.util.Map;
import java.util.UUID;

/** Signs access tokens with the private key, which nothing else has (ADR 0008). */
public interface TokenSigner {
    /**
     * @param audience the side that accepts the token
     * @param claims by the names of TokenClaims, besides those that every token has
     */
    AccessToken sign(String audience, String loginId, String displayName, UUID session, Map<String, String> claims);
}
