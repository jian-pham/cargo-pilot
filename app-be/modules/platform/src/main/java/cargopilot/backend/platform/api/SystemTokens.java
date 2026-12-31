package cargopilot.backend.platform.api;

import java.util.UUID;

/** Signs the access tokens of system administrators, because platform alone holds the private key (ADR 0008). */
public interface SystemTokens {
    /** Opens the calls under /api/system and nothing else. Who may have one is for the caller to decide. */
    AccessToken issue(String loginId, String displayName, UUID session);
}
