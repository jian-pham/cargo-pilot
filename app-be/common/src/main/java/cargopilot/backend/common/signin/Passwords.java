package cargopilot.backend.common.signin;

import cargopilot.backend.common.error.Problem;
import java.nio.charset.StandardCharsets;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Which passwords may be chosen, and whether one is right. */
class Passwords {
    private static final int MIN_LENGTH = 12;
    /** BCrypt reads no more. A longer one is refused, never cut. */
    private static final int MAX_BYTES = 72;

    private final PasswordEncoder encoder;
    private final String decoyHash;

    Passwords(PasswordEncoder encoder) {
        this.encoder = encoder;
        this.decoyHash = encoder.encode("no user has this password");
    }

    /** @param hash null for an unknown login, which takes as long, so timing does not tell which ones exist */
    boolean matches(String password, String hash) {
        return encoder.matches(password, hash == null ? decoyHash : hash);
    }

    String hash(String password) {
        return encoder.encode(password);
    }

    static void check(String password) {
        if (password.codePointCount(0, password.length()) < MIN_LENGTH) {
            throw Problem.field("password", "tooShort", MIN_LENGTH);
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
            throw Problem.field("password", "tooManyBytes");
        }
    }
}
