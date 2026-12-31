package cargopilot.backend.common.signin;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Where a link to choose a password leads. The secret stands after the #, which a browser never sends to a server.
 *
 * @param address the public address of the frontend, such as https://app.example
 * @param ttl how long a link works
 */
@ConfigurationProperties("cargopilot.password-links")
public record PasswordLinks(String address, Duration ttl) {
    public PasswordLinks {
        if (address == null || !address.matches("https?://[^/?#\\s]+")) {
            throw new IllegalStateException("PUBLIC_URL must be the address people open, such as https://app.example, without a path");
        }
    }

    public String ofSystem(String token) {
        return address + "/system/password#" + token;
    }

    /** Names the tenant too, because a token is looked up in the tenant's own database. */
    public String ofTenant(String tenant, String token) {
        return address + "/password#" + tenant + "." + token;
    }
}
