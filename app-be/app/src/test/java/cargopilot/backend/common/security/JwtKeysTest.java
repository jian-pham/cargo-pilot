package cargopilot.backend.common.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nimbusds.jose.jwk.JWK;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class JwtKeysTest {
    @TempDir
    Path directory;

    /** The steps of 06-operations/README.md. */
    @Test
    void aReplacedKeyStaysPublishedUntilItsFileIsDeleted() throws Exception {
        String old = new JwtKeys(directory, "old", true).signingKey().getKeyID();
        var keys = new JwtKeys(directory, "new", true);
        String current = keys.signingKey().getKeyID();
        Files.delete(directory.resolve("old.private.der"));
        assertThat(keys.publicKeys().getKeys()).extracting(JWK::getKeyID).containsExactlyInAnyOrder(old, current);
        assertThat(keys.publicKeys().getKeys()).noneMatch(JWK::isPrivate);
        Files.delete(directory.resolve("old.public.der"));
        assertThat(keys.publicKeys().getKeys()).extracting(JWK::getKeyID).containsExactly(current);
    }

    @Test
    void aNewPairUnderAnOldNameHasAnotherId() throws Exception {
        String first = new JwtKeys(directory, "dev", true).signingKey().getKeyID();
        assertThat(new JwtKeys(directory, "dev", true).signingKey().getKeyID()).isEqualTo(first);
        Files.delete(directory.resolve("dev.private.der"));
        Files.delete(directory.resolve("dev.public.der"));
        assertThat(new JwtKeys(directory, "dev", true).signingKey().getKeyID()).isNotEqualTo(first);
    }

    @Test
    void refusesToSignWithoutAUsablePair() throws Exception {
        assertThatThrownBy(() -> new JwtKeys(directory, "", false).signingKey()).hasMessageContaining("JWT_KEY_ID");
        assertThatThrownBy(() -> new JwtKeys(directory, "../a", false).signingKey()).hasMessageContaining("JWT_KEY_ID");
        assertThatThrownBy(() -> new JwtKeys(directory, "a", false).publicKeys()).hasMessageContaining("no public token key");
        new JwtKeys(directory, "a", true);
        new JwtKeys(directory, "b", true);
        Files.copy(directory.resolve("b.private.der"), Files.newOutputStream(directory.resolve("a.private.der")));
        assertThatThrownBy(() -> new JwtKeys(directory, "a", false).signingKey()).hasMessageContaining("not a pair");
    }
}
